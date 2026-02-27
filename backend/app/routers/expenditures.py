"""
Expenditures router — uses supabase-py over HTTPS (IPv4 compatible).
"""
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.database import get_db
from app.schemas.schemas import ExpenditureCreate, ExpenditureResponse
from app.utils.auth import get_current_user

router = APIRouter(prefix="/expenditures", tags=["expenditures"])


@router.get("/{campaign_id}", response_model=list[ExpenditureResponse])
def list_expenditures(campaign_id: str, db: Client = Depends(get_db)):
    result = (
        db.table("expenditures")
        .select("*")
        .eq("campaign_id", campaign_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.post("/", response_model=ExpenditureResponse, status_code=201)
def create_expenditure(
    payload: ExpenditureCreate, 
    user_id: str = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    # Verify campaign ownership
    campaign_res = db.table("campaigns").select("creator_id").eq("id", payload.campaign_id).execute()
    if not campaign_res.data:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if str(campaign_res.data[0].get("creator_id")) != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to log expenditures for this campaign")

    data = payload.model_dump(mode="json", exclude_none=True)
    result = db.table("expenditures").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to save expenditure")
    return result.data[0]
