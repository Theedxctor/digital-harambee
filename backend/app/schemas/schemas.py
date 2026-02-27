"""
Pydantic schemas for request/response validation.
Works with supabase-py (data returned as plain dicts, not ORM objects).
"""

from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Campaign schemas
# ---------------------------------------------------------------------------

class CampaignCreate(BaseModel):
    title: str = Field(..., max_length=255)
    description: str | None = None
    target_amount: Decimal = Field(..., gt=0)
    category: str | None = None
    is_private: bool = False


class CampaignResponse(BaseModel):
    id: str
    title: str
    description: str | None = None
    target_amount: float
    current_amount: float = 0.0
    category: str | None = None
    status: str = "active"
    is_private: bool = False
    creator_id: str | None = None
    created_at: str | None = None


# backward-compat alias
CampaignOut = CampaignResponse


# ---------------------------------------------------------------------------
# Contribution schemas
# ---------------------------------------------------------------------------

class SmsParseRequest(BaseModel):
    sms_text: str = Field(..., description="Raw M-Pesa SMS confirmation text")


class ContributionCreate(BaseModel):
    campaign_id: str
    mpesa_code: str
    amount: Decimal = Field(..., gt=0)
    contributor_name: str | None = None
    phone: str | None = None
    sms_type: Literal["received", "buygoods", "paybill"] | None = None


class ContributionResponse(BaseModel):
    id: str
    campaign_id: str
    amount: float
    contributor_name: str | None = None
    phone: str | None = None
    mpesa_code: str
    sms_type: str | None = None
    is_verified: bool = False
    created_at: str | None = None


ContributionOut = ContributionResponse


# ---------------------------------------------------------------------------
# Expenditure schemas
# ---------------------------------------------------------------------------

class ExpenditureCreate(BaseModel):
    campaign_id: str
    amount: Decimal = Field(..., gt=0)
    description: str | None = None
    receipt_url: str | None = None


class ExpenditureResponse(BaseModel):
    id: str
    campaign_id: str
    amount: float
    description: str | None = None
    receipt_url: str | None = None
    created_at: str | None = None


ExpenditureOut = ExpenditureResponse
