"""
Contributions router.

POST /contributions/parse  — Parse raw SMS, return structured data (no DB write)
POST /contributions/       — Save a verified contribution to DB
GET  /contributions/{campaign_id} — List contributions for a campaign
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign, Contribution
from app.schemas.schemas import ContributionCreate, ContributionOut, SmsParseRequest
from app.utils.mpesa_parser import ParsedTransaction, parse_mpesa_sms

router = APIRouter()


@router.post("/parse", response_model=ParsedTransaction)
def parse_sms(body: SmsParseRequest):
    """Parse a raw M-Pesa SMS and return structured data. Does NOT write to DB."""
    result = parse_mpesa_sms(body.sms_text)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not parse SMS. Make sure it is a valid M-Pesa confirmation message.",
        )
    return result


@router.post("/", response_model=ContributionOut, status_code=status.HTTP_201_CREATED)
def create_contribution(body: ContributionCreate, db: Session = Depends(get_db)):
    """Save a verified contribution and update the campaign's current_amount."""
    # Verify the campaign exists
    campaign = db.query(Campaign).filter(Campaign.id == body.campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # Prevent duplicate M-Pesa codes
    existing = (
        db.query(Contribution).filter(Contribution.mpesa_code == body.mpesa_code).first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Transaction {body.mpesa_code} has already been recorded.",
        )

    contribution = Contribution(
        campaign_id=body.campaign_id,
        amount=body.amount,
        contributor_name=body.contributor_name,
        phone=body.phone,
        mpesa_code=body.mpesa_code,
        sms_type=body.sms_type,
        is_verified=True,
        created_at=datetime.utcnow(),
    )
    db.add(contribution)

    # Update campaign running total
    campaign.current_amount = (campaign.current_amount or 0) + body.amount

    db.commit()
    db.refresh(contribution)

    # Serialize created_at for response
    contribution.created_at = contribution.created_at.isoformat()
    return contribution


@router.get("/{campaign_id}", response_model=list[ContributionOut])
def list_contributions(campaign_id: uuid.UUID, db: Session = Depends(get_db)):
    """Return all contributions for a campaign, newest first."""
    contributions = (
        db.query(Contribution)
        .filter(Contribution.campaign_id == campaign_id)
        .order_by(Contribution.created_at.desc())
        .all()
    )
    for c in contributions:
        c.created_at = c.created_at.isoformat()
    return contributions
