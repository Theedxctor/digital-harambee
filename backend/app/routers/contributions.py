"""
Contributions router — uses supabase-py over HTTPS (IPv4 compatible).
"""
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.database import get_db
from app.schemas.schemas import ContributionCreate, ContributionResponse, SmsParseRequest
from app.utils.auth import get_current_user
from app.utils.mpesa_parser import parse_mpesa_sms

router = APIRouter(prefix="/contributions", tags=["contributions"])


@router.post("/parse")
def parse_sms(payload: SmsParseRequest):
    """Parse an M-Pesa SMS without saving — returns structured preview."""
    result = parse_mpesa_sms(payload.sms_text)
    if result is None:
        raise HTTPException(
            status_code=422,
            detail="Could not parse SMS. Make sure it is a valid M-Pesa confirmation message.",
        )
    return result


@router.get("/{campaign_id}", response_model=list[ContributionResponse])
def list_contributions(campaign_id: str, db: Client = Depends(get_db)):
    result = (
        db.table("contributions")
        .select("*")
        .eq("campaign_id", campaign_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.post("/", response_model=ContributionResponse, status_code=201)
def create_contribution(
    payload: ContributionCreate, 
    user_id: str = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    # Verify campaign exists and user is the creator
    campaign_res = db.table("campaigns").select("creator_id", "current_amount").eq("id", payload.campaign_id).execute()
    if not campaign_res.data:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if str(campaign_res.data[0].get("creator_id")) != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to log contributions for this campaign")

    # Duplicate M-Pesa code guard
    existing = (
        db.table("contributions")
        .select("id")
        .eq("mpesa_code", payload.mpesa_code)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=409,
            detail=f"M-Pesa code {payload.mpesa_code} has already been recorded.",
        )

    # Insert contribution
    data = payload.model_dump(mode="json", exclude_none=True)
    result = db.table("contributions").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to save contribution")

    contribution = result.data[0]

    # Atomically update campaign total
    old = float(campaign_res.data[0]["current_amount"] or 0)
    db.table("campaigns").update({"current_amount": old + float(payload.amount)}).eq(
        "id", payload.campaign_id
    ).execute()

    return contribution
