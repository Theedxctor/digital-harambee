"""
Unit tests for the M-Pesa SMS parser.
Run with: pytest tests/test_mpesa_parser.py -v
"""

import pytest
from app.utils.mpesa_parser import parse_mpesa_sms


# ---------------------------------------------------------------------------
# RECEIVED tests
# ---------------------------------------------------------------------------

def test_received_with_phone():
    sms = (
        "RCE4H2KWPS confirmed. You have received Ksh1,000.00 from JOHN DOE "
        "0712345678 on 27/2/26 at 10:23 AM. New M-PESA balance is Ksh5,000.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.sms_type == "received"
    assert result.transaction_code == "RCE4H2KWPS"
    assert result.amount == 1000.0
    assert "John Doe" in result.contributor_name
    assert result.phone == "0712345678"
    assert result.date == "27/2/26"
    assert "10:23" in result.time


def test_received_real_world_no_space_double_space():
    """Real SMS: 'Confirmed.You' (no space) and 'DYLAN  SAISI' (double space)."""
    sms = (
        "UBQM97NR6L Confirmed.You have received Ksh368.00 from DYLAN  SAISI "
        "0790160321 on 26/2/26 at 3:00 PM  New M-PESA balance is Ksh475.73. "
        "Earn interest daily on Ziidi MMF,Dial *334#"
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.sms_type == "received"
    assert result.transaction_code == "UBQM97NR6L"
    assert result.amount == 368.0
    assert "Dylan" in result.contributor_name
    assert "Saisi" in result.contributor_name
    assert result.phone == "0790160321"
    assert result.date == "26/2/26"


def test_received_without_phone():
    sms = (
        "QGH3K2KWPS confirmed. You have received Ksh500.00 from JANE WANJIKU "
        "on 27/2/26 at 3:15 PM. New M-PESA balance is Ksh2,500.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.sms_type == "received"
    assert result.amount == 500.0
    assert result.phone is None
    assert "Jane Wanjiku" in result.contributor_name


def test_received_large_amount_with_commas():
    sms = (
        "ABC1234567 confirmed. You have received Ksh10,000.00 from PETER KAMAU "
        "0722000111 on 1/1/2025 at 8:00 AM. New M-PESA balance is Ksh20,000.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.amount == 10000.0


# ---------------------------------------------------------------------------
# BUY GOODS tests
# ---------------------------------------------------------------------------

def test_buygoods_standard():
    sms = (
        "SKE6QQ7ONK Confirmed. Ksh500.00 paid to JAVA HOUSE (Till No. 123456) "
        "on 27/2/26 at 2:30 PM. New M-PESA balance is Ksh4,500.00. "
        "Transaction cost, Ksh0.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.sms_type == "buygoods"
    assert result.transaction_code == "SKE6QQ7ONK"
    assert result.amount == 500.0
    assert "Java House" in result.business_name
    assert result.till_number == "123456"


def test_buygoods_amount_with_commas():
    sms = (
        "XYZ9876543 Confirmed. Ksh2,500.00 paid to CARREFOUR KENYA (Till No. 999888) "
        "on 15/3/26 at 1:00 PM. New M-PESA balance is Ksh1,000.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.amount == 2500.0
    assert result.till_number == "999888"


# ---------------------------------------------------------------------------
# PAY BILL tests
# ---------------------------------------------------------------------------

def test_paybill_standard():
    sms = (
        "QGH3K2LMNP Confirmed. Ksh2,500.00 sent to KENYA POWER for account 123456789 "
        "on 27/2/26 at 9:15 AM. New M-PESA balance is Ksh2,000.00. "
        "Transaction cost, Ksh30.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.sms_type == "paybill"
    assert result.transaction_code == "QGH3K2LMNP"
    assert result.amount == 2500.0
    assert "Kenya Power" in result.business_name
    assert result.account_number == "123456789"


def test_paybill_account_with_letters():
    sms = (
        "MNP1234567 Confirmed. Ksh3,000.00 sent to NAIROBI WATER for account ACC-00123 "
        "on 5/4/26 at 11:30 AM. New M-PESA balance is Ksh500.00."
    )
    result = parse_mpesa_sms(sms)
    assert result is not None
    assert result.account_number == "ACC-00123"


# ---------------------------------------------------------------------------
# Invalid / garbage SMS
# ---------------------------------------------------------------------------

def test_invalid_sms_returns_none():
    assert parse_mpesa_sms("Hello there, how are you?") is None
    assert parse_mpesa_sms("") is None
    assert parse_mpesa_sms("Your OTP is 123456. Do not share.") is None
