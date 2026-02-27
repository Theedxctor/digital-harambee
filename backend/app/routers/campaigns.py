"""
Campaigns router.

POST /campaigns/      — Create new campaign
GET  /campaigns/      — List all active campaigns
GET  /campaigns/{id}  — Single campaign with live totals
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign
from app.schemas.schemas import CampaignCreate, CampaignOut

router = APIRouter()


@router.post("/", response_model=CampaignOut, status_code=201)
def create_campaign(body: CampaignCreate, db: Session = Depends(get_db)):
    campaign = Campaign(
        title=body.title,
        description=body.description,
        target_amount=body.target_amount,
        category=body.category,
        created_at=datetime.utcnow(),
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    campaign.created_at = campaign.created_at.isoformat()
    return campaign


@router.get("/", response_model=list[CampaignOut])
def list_campaigns(db: Session = Depends(get_db)):
    campaigns = db.query(Campaign).filter(Campaign.status == "active").all()
    for c in campaigns:
        c.created_at = c.created_at.isoformat()
    return campaigns


@router.get("/{campaign_id}", response_model=CampaignOut)
def get_campaign(campaign_id: uuid.UUID, db: Session = Depends(get_db)):
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    campaign.created_at = campaign.created_at.isoformat()
    return campaign
