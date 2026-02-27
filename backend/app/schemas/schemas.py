"""
Pydantic schemas for request/response validation.
"""

import uuid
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


class CampaignOut(BaseModel):
    id: uuid.UUID
    title: str
    description: str | None
    target_amount: Decimal
    current_amount: Decimal
    category: str | None
    status: str
    created_at: str

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Contribution schemas
# ---------------------------------------------------------------------------

class SmsParseRequest(BaseModel):
    sms_text: str = Field(..., description="Raw M-Pesa SMS confirmation text")


class ContributionCreate(BaseModel):
    campaign_id: uuid.UUID
    mpesa_code: str
    amount: Decimal = Field(..., gt=0)
    contributor_name: str | None = None
    phone: str | None = None
    sms_type: Literal["received", "buygoods", "paybill"] | None = None


class ContributionOut(BaseModel):
    id: uuid.UUID
    campaign_id: uuid.UUID
    amount: Decimal
    contributor_name: str | None
    phone: str | None
    mpesa_code: str
    sms_type: str | None
    is_verified: bool
    created_at: str

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Expenditure schemas
# ---------------------------------------------------------------------------

class ExpenditureCreate(BaseModel):
    campaign_id: uuid.UUID
    amount: Decimal = Field(..., gt=0)
    description: str | None = None
    receipt_url: str | None = None


class ExpenditureOut(BaseModel):
    id: uuid.UUID
    campaign_id: uuid.UUID
    amount: Decimal
    description: str | None
    receipt_url: str | None
    created_at: str

    model_config = {"from_attributes": True}
