"""
mpesa_parser.py
Parses M-Pesa SMS confirmation messages into structured data.

Supported formats:
  - RECEIVED  : "You have received Ksh... from NAME PHONE on DATE at TIME"
  - BUYGOODS  : "Ksh... paid to BUSINESS (Till No. XXXX) on DATE at TIME"
  - PAYBILL   : "Ksh... sent to BUSINESS for account ACCOUNT on DATE at TIME"
"""

import re
from typing import Literal

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# Pydantic output model
# ---------------------------------------------------------------------------

class ParsedTransaction(BaseModel):
    transaction_code: str
    amount: float
    sms_type: Literal["received", "buygoods", "paybill"]
    contributor_name: str | None = None   # "received" only
    phone: str | None = None              # "received" only (optional)
    business_name: str | None = None      # "buygoods" / "paybill"
    till_number: str | None = None        # "buygoods" only
    account_number: str | None = None     # "paybill" only
    date: str
    time: str


# ---------------------------------------------------------------------------
# Regex patterns
# ---------------------------------------------------------------------------

# 1. Money Received (person → admin's M-Pesa)
# Examples (real M-Pesa variations):
#   RCE4H2KWPS confirmed. You have received Ksh1,000.00 from JOHN DOE 0712345678
#   on 27/2/26 at 10:23 AM. New M-PESA balance is Ksh5,000.00.
#
#   UBQM97NR6L Confirmed.You have received Ksh368.00 from DYLAN  SAISI 0790160321
#   on 26/2/26 at 3:00 PM  New M-PESA balance is Ksh475.73.
#   (note: no space after "Confirmed." and double space in name)
RECEIVED_PATTERN = re.compile(
    r"(?P<transaction_code>[A-Z0-9]{10})\s+[Cc]onfirmed\.\s*"  # \s* — space optional
    r"You have received\s+Ksh(?P<amount>[\d,]+\.\d{2})\s+"
    r"from\s+(?P<name>[A-Z][A-Z\s]+?)"          # lazy name — stops before phone or 'on'
    r"\s+(?P<phone>0\d{9})?\s*"                 # phone optional; leading \s+ eats double-spaces
    r"on\s+(?P<date>\d{1,2}/\d{1,2}/\d{2,4})\s+"
    r"at\s+(?P<time>\d{1,2}:\d{2}\s*[AP]M)",
    re.IGNORECASE,
)

# 2. Buy Goods — customer pays a Till Number
# Example:
#   SKE6QQ7ONK Confirmed. Ksh500.00 paid to JAVA HOUSE (Till No. 123456)
#   on 27/2/26 at 2:30 PM. New M-PESA balance is Ksh4,500.00.
BUYGOODS_PATTERN = re.compile(
    r"(?P<transaction_code>[A-Z0-9]{10})\s+[Cc]onfirmed\.\s+"
    r"Ksh(?P<amount>[\d,]+\.\d{2})\s+paid to\s+"
    r"(?P<business_name>[A-Z0-9][A-Z0-9\s&'\-\.]+?)\s*"
    r"\(Till No\.\s*(?P<till_number>\d+)\)\s+"
    r"on\s+(?P<date>\d{1,2}/\d{1,2}/\d{2,4})\s+"
    r"at\s+(?P<time>\d{1,2}:\d{2}\s*[AP]M)",
    re.IGNORECASE,
)

# 3. Pay Bill — customer pays to a Paybill + account number
# Example:
#   QGH3K2LMNP Confirmed. Ksh2,500.00 sent to KENYA POWER for account 123456789
#   on 27/2/26 at 9:15 AM. New M-PESA balance is Ksh2,000.00.
PAYBILL_PATTERN = re.compile(
    r"(?P<transaction_code>[A-Z0-9]{10})\s+[Cc]onfirmed\.\s+"
    r"Ksh(?P<amount>[\d,]+\.\d{2})\s+sent to\s+"
    r"(?P<business_name>[A-Z0-9][A-Z0-9\s&'\-\.]+?)\s+"
    r"for account\s+(?P<account_number>\S+)\s+"
    r"on\s+(?P<date>\d{1,2}/\d{1,2}/\d{2,4})\s+"
    r"at\s+(?P<time>\d{1,2}:\d{2}\s*[AP]M)",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _clean_amount(raw: str) -> float:
    """Strip commas and convert amount string to float. e.g. '1,000.00' → 1000.0"""
    return float(raw.replace(",", ""))


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def parse_mpesa_sms(sms_text: str) -> ParsedTransaction | None:
    """
    Detect SMS type and parse it into a ParsedTransaction.
    Returns None if the SMS does not match any known M-Pesa format.
    """
    text = sms_text.strip()

    # --- Try RECEIVED ---
    m = RECEIVED_PATTERN.search(text)
    if m:
        return ParsedTransaction(
            transaction_code=m.group("transaction_code").upper(),
            amount=_clean_amount(m.group("amount")),
            sms_type="received",
            contributor_name=m.group("name").strip().title(),
            phone=m.group("phone"),
            date=m.group("date"),
            time=m.group("time").strip(),
        )

    # --- Try BUY GOODS ---
    m = BUYGOODS_PATTERN.search(text)
    if m:
        return ParsedTransaction(
            transaction_code=m.group("transaction_code").upper(),
            amount=_clean_amount(m.group("amount")),
            sms_type="buygoods",
            business_name=m.group("business_name").strip().title(),
            till_number=m.group("till_number"),
            date=m.group("date"),
            time=m.group("time").strip(),
        )

    # --- Try PAY BILL ---
    m = PAYBILL_PATTERN.search(text)
    if m:
        return ParsedTransaction(
            transaction_code=m.group("transaction_code").upper(),
            amount=_clean_amount(m.group("amount")),
            sms_type="paybill",
            business_name=m.group("business_name").strip().title(),
            account_number=m.group("account_number"),
            date=m.group("date"),
            time=m.group("time").strip(),
        )

    return None
