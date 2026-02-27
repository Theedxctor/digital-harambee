"""
Expenditures router.

POST /expenditures/             — Admin adds expenditure with receipt
GET  /expenditures/{campaign_id} — List expenditures for a campaign
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign, Expenditure
from app.schemas.schemas import ExpenditureCreate, ExpenditureOut

router = APIRouter()


@router.post("/", response_model=ExpenditureOut, status_code=201)
def create_expenditure(body: ExpenditureCreate, db: Session = Depends(get_db)):
    campaign = db.query(Campaign).filter(Campaign.id == body.campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    expenditure = Expenditure(
        campaign_id=body.campaign_id,
        amount=body.amount,
        description=body.description,
        receipt_url=body.receipt_url,
        created_at=datetime.utcnow(),
    )
    db.add(expenditure)
    db.commit()
    db.refresh(expenditure)
    expenditure.created_at = expenditure.created_at.isoformat()
    return expenditure


@router.get("/{campaign_id}", response_model=list[ExpenditureOut])
def list_expenditures(campaign_id: uuid.UUID, db: Session = Depends(get_db)):
    expenditures = (
        db.query(Expenditure)
        .filter(Expenditure.campaign_id == campaign_id)
        .order_by(Expenditure.created_at.desc())
        .all()
    )
    for e in expenditures:
        e.created_at = e.created_at.isoformat()
    return expenditures
