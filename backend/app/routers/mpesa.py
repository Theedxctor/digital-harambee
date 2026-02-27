"""
M-Pesa Daraja router.

Endpoints:
  POST /mpesa/stk-push         — Initiate payment prompt on contributor's phone
  POST /mpesa/callback         — Receive Daraja payment notification (auto-saves contribution)
  GET  /mpesa/status/{id}      — Query status of a pending STK Push
  GET  /mpesa/health           — Check if Daraja credentials are configured
"""

import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from supabase import Client

from app.database import get_db
from app.utils.daraja import (
    format_phone,
    initiate_stk_push,
    query_stk_status,
    _is_configured,
)
from app.utils.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/mpesa", tags=["mpesa"])


# ── Request/Response schemas ──────────────────────────────────────────────────

class STKPushRequest(BaseModel):
    phone: str = Field(..., description="Phone number e.g. 0712345678 or 254712345678")
    amount: float = Field(..., gt=0, description="Amount in KES")
    campaign_id: str = Field(..., description="UUID of the campaign")
    contributor_name: str | None = Field(None, description="Optional name of the contributor")
    account_ref: str = Field(..., max_length=12, description="Short reference (max 12 chars)")
    description: str = Field("Harambee Contribution", max_length=13)


class STKPushResponse(BaseModel):
    merchant_request_id: str
    checkout_request_id: str
    response_description: str
    customer_message: str


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/health")
def daraja_health():
    """Returns whether Daraja credentials are configured."""
    configured = _is_configured()
    return {
        "configured": configured,
        "message": "Daraja ready" if configured else "Set DARAJA_CONSUMER_KEY, DARAJA_CONSUMER_SECRET, DARAJA_PASSKEY in .env",
    }


@router.post("/stk-push", response_model=STKPushResponse)
def stk_push(
    payload: STKPushRequest,
    user_id: str = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """
    Initiate an M-Pesa STK Push request.
    The contributor's phone will display a PIN prompt.
    On success, Daraja calls POST /mpesa/callback automatically.
    """
    # Verify campaign ownership
    campaign_res = db.table("campaigns").select("creator_id").eq("id", payload.campaign_id).execute()
    if not campaign_res.data:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if str(campaign_res.data[0].get("creator_id")) != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to request payments for this campaign")

    result = initiate_stk_push(
        phone=payload.phone,
        amount=int(payload.amount),
        account_ref=payload.account_ref,
        transaction_desc=payload.description,
    )

    response_code = result.get("ResponseCode", "1")
    if response_code != "0":
        raise HTTPException(
            status_code=400,
            detail=result.get("ResponseDescription", "STK Push failed"),
        )

    # Save pending STK metadata so the callback knows which campaign to credit
    db.table("pending_stk").insert({
        "checkout_request_id": result["CheckoutRequestID"],
        "merchant_request_id": result["MerchantRequestID"],
        "campaign_id": payload.campaign_id,
        "contributor_name": payload.contributor_name,
        "phone": payload.phone,
        "amount": payload.amount,
    }).execute()

    return STKPushResponse(
        merchant_request_id=result["MerchantRequestID"],
        checkout_request_id=result["CheckoutRequestID"],
        response_description=result["ResponseDescription"],
        customer_message=result["CustomerMessage"],
    )


@router.post("/callback")
async def mpesa_callback(payload: dict, db: Client = Depends(get_db)):
    """
    Daraja callback — called automatically by Safaricom when a payment completes.
    Parses the result, saves the contribution, and updates the campaign total.

    Callback body structure:
    {
      "Body": {
        "stkCallback": {
          "MerchantRequestID": "...",
          "CheckoutRequestID": "...",
          "ResultCode": 0,         # 0 = success
          "ResultDesc": "...",
          "CallbackMetadata": {
            "Item": [
              {"Name": "Amount", "Value": 368.0},
              {"Name": "MpesaReceiptNumber", "Value": "UBQM97NR6L"},
              {"Name": "Balance"},
              {"Name": "TransactionDate", "Value": 20260227150000},
              {"Name": "PhoneNumber", "Value": 254790160321}
            ]
          }
        }
      }
    }
    """
    try:
        callback = payload.get("Body", {}).get("stkCallback", {})
        result_code = callback.get("ResultCode")
        logger.info(
            "Daraja callback received — ResultCode: %s CheckoutID: %s",
            result_code,
            callback.get("CheckoutRequestID"),
        )

        if result_code != 0:
            logger.warning("STK Push failed/cancelled: %s", callback.get("ResultDesc"))
            return {"ResultCode": 0, "ResultDesc": "Accepted"}  # Always 200 to Daraja

        # Parse CallbackMetadata items into a dict
        items = callback.get("CallbackMetadata", {}).get("Item", [])
        meta = {item["Name"]: item.get("Value") for item in items}

        amount      = float(meta.get("Amount", 0))
        mpesa_code  = str(meta.get("MpesaReceiptNumber", ""))
        phone       = str(meta.get("PhoneNumber", ""))
        tx_date     = str(meta.get("TransactionDate", ""))

        if not mpesa_code or amount <= 0:
            logger.error("Callback missing key fields: %s", meta)
            return {"ResultCode": 0, "ResultDesc": "Accepted"}

        # --- Look up campaign_id from MerchantRequestID stored in a pending_stk table
        # For simplicity, we pull campaign_id from the account reference stored in
        # pending STK requests table (keyed by CheckoutRequestID).
        checkout_id = callback.get("CheckoutRequestID", "")
        campaign_id = None

        pending = (
            db.table("pending_stk")
            .select("campaign_id, contributor_name")
            .eq("checkout_request_id", checkout_id)
            .execute()
        )
        contributor_name = None
        if pending.data:
            campaign_id = pending.data[0]["campaign_id"]
            contributor_name = pending.data[0].get("contributor_name")

        # Deduplicate by M-Pesa code
        existing = db.table("contributions").select("id").eq("mpesa_code", mpesa_code).execute()
        if existing.data:
            logger.info("Duplicate callback for %s — ignored", mpesa_code)
            return {"ResultCode": 0, "ResultDesc": "Accepted"}

        # Save contribution
        contribution_data = {
            "campaign_id": campaign_id,
            "mpesa_code":  mpesa_code,
            "amount":      amount,
            "phone":       phone,
            "contributor_name": contributor_name,
            "sms_type":    "received",
            "is_verified": True,
        }
        db.table("contributions").insert(contribution_data).execute()

        # Update campaign total
        if campaign_id:
            campaign = db.table("campaigns").select("current_amount").eq("id", campaign_id).execute()
            if campaign.data:
                old = float(campaign.data[0]["current_amount"] or 0)
                db.table("campaigns").update({"current_amount": old + amount}).eq("id", campaign_id).execute()

        logger.info("Contribution saved: KSh %.2f code=%s", amount, mpesa_code)

    except Exception as exc:
        logger.exception("Error processing Daraja callback: %s", exc)

    # Always return success to Daraja (prevents retries)
    return {"ResultCode": 0, "ResultDesc": "Accepted"}


@router.get("/status/{checkout_request_id}")
def stk_status(checkout_request_id: str):
    """Query the status of a pending STK Push request."""
    result = query_stk_status(checkout_request_id)
    return {
        "result_code": result.get("ResultCode"),
        "result_desc": result.get("ResultDesc"),
        "raw": result,
    }
