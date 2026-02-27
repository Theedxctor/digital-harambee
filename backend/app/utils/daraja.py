"""
daraja.py — Safaricom Daraja API client (Sandbox).

Covers:
  - OAuth2 access token (cached for its 1-hour lifetime)
  - STK Push (Lipa na M-Pesa Online)
  - STK Push transaction status query

Sandbox base URL: https://sandbox.safaricom.co.ke
Production base URL: https://api.safaricom.co.ke
"""

import base64
import logging
import os
from datetime import datetime
from functools import lru_cache

import httpx
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# ── Config from environment ───────────────────────────────────────────────────
CONSUMER_KEY    = os.getenv("DARAJA_CONSUMER_KEY", "")
CONSUMER_SECRET = os.getenv("DARAJA_CONSUMER_SECRET", "")
SHORTCODE       = os.getenv("DARAJA_SHORTCODE", "174379")       # sandbox default
PASSKEY         = os.getenv("DARAJA_PASSKEY", "")
CALLBACK_URL    = os.getenv("DARAJA_CALLBACK_URL", "")
ENVIRONMENT     = os.getenv("ENVIRONMENT", "sandbox")

BASE_URL = (
    "https://api.safaricom.co.ke"
    if ENVIRONMENT == "production"
    else "https://sandbox.safaricom.co.ke"
)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _is_configured() -> bool:
    return bool(CONSUMER_KEY and CONSUMER_SECRET and PASSKEY)


def generate_password(timestamp: str) -> str:
    """base64(shortcode + passkey + timestamp) — required by STK Push."""
    raw = f"{SHORTCODE}{PASSKEY}{timestamp}"
    return base64.b64encode(raw.encode()).decode()


def get_timestamp() -> str:
    return datetime.now().strftime("%Y%m%d%H%M%S")


def format_phone(phone: str) -> str:
    """Normalize phone to 2547XXXXXXXX format."""
    phone = phone.strip().replace(" ", "").replace("-", "")
    if phone.startswith("0"):
        return "254" + phone[1:]
    if phone.startswith("+"):
        return phone[1:]
    return phone


# ── OAuth token (cached until app restart) ────────────────────────────────────

_token_cache: dict = {}


def get_access_token() -> str:
    """
    Fetch OAuth2 access token from Daraja.
    Simple in-memory cache; tokens last 1 hour on Daraja's side.
    """
    from fastapi import HTTPException

    if not _is_configured():
        raise HTTPException(
            status_code=503,
            detail=(
                "Daraja credentials not configured. "
                "Set DARAJA_CONSUMER_KEY, DARAJA_CONSUMER_SECRET, and DARAJA_PASSKEY in .env"
            ),
        )

    # Return cached token if still valid (conservative: re-fetch after 55 min)
    import time
    if _token_cache.get("token") and time.time() < _token_cache.get("expires_at", 0):
        return _token_cache["token"]

    credentials = base64.b64encode(f"{CONSUMER_KEY}:{CONSUMER_SECRET}".encode()).decode()
    try:
        resp = httpx.get(
            f"{BASE_URL}/oauth/v1/generate?grant_type=client_credentials",
            headers={"Authorization": f"Basic {credentials}"},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        token = data["access_token"]
        import time
        _token_cache["token"] = token
        _token_cache["expires_at"] = time.time() + (55 * 60)  # 55 minutes
        logger.info("Daraja: obtained fresh access token.")
        return token
    except httpx.HTTPError as exc:
        logger.error("Daraja token fetch failed: %s", exc)
        raise HTTPException(status_code=502, detail=f"Daraja auth failed: {exc}")


# ── STK Push ──────────────────────────────────────────────────────────────────

def initiate_stk_push(
    phone: str,
    amount: int,
    account_ref: str,
    transaction_desc: str = "Harambee Contribution",
) -> dict:
    """
    Initiates Lipa na M-Pesa Online (STK Push).

    Args:
        phone:            Contributor's phone in 2547XXXXXXXX format.
        amount:           Integer amount in KES (no decimals for STK Push).
        account_ref:      Short reference shown on the phone (e.g. campaign title).
        transaction_desc: Description shown in the M-Pesa dialog.

    Returns:
        Daraja API response dict (contains CheckoutRequestID for status lookup).
    """
    from fastapi import HTTPException

    token    = get_access_token()
    ts       = get_timestamp()
    password = generate_password(ts)
    phone    = format_phone(phone)

    payload = {
        "BusinessShortCode": SHORTCODE,
        "Password":          password,
        "Timestamp":         ts,
        "TransactionType":   "CustomerPayBillOnline",
        "Amount":            max(1, int(amount)),      # min KSh 1
        "PartyA":            phone,
        "PartyB":            SHORTCODE,
        "PhoneNumber":       phone,
        "CallBackURL":       CALLBACK_URL,
        "AccountReference":  account_ref[:12],         # max 12 chars
        "TransactionDesc":   transaction_desc[:13],    # max 13 chars
    }

    try:
        resp = httpx.post(
            f"{BASE_URL}/mpesa/stkpush/v1/processrequest",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
            timeout=15,
        )
        resp.raise_for_status()
        data = resp.json()
        logger.info("STK Push initiated: %s", data.get("CheckoutRequestID"))
        return data
    except httpx.HTTPError as exc:
        err_body = ""
        if hasattr(exc, "response") and exc.response is not None:
            err_body = exc.response.text
        logger.error("STK Push failed: %s | Body: %s", exc, err_body)
        raise HTTPException(status_code=502, detail=f"STK Push failed: {exc} | {err_body}")


# ── STK Push Status Query ─────────────────────────────────────────────────────

def query_stk_status(checkout_request_id: str) -> dict:
    """Query the status of a pending STK Push transaction."""
    from fastapi import HTTPException

    token = get_access_token()
    ts    = get_timestamp()

    payload = {
        "BusinessShortCode": SHORTCODE,
        "Password":          generate_password(ts),
        "Timestamp":         ts,
        "CheckoutRequestID": checkout_request_id,
    }
    try:
        resp = httpx.post(
            f"{BASE_URL}/mpesa/stkpushquery/v1/query",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
            timeout=10,
        )
        resp.raise_for_status()
        return resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Status query failed: {exc}")
