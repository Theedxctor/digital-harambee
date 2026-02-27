"""
Campaigns router — uses supabase-py over HTTPS (IPv4 compatible).
"""
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.database import get_db
from app.schemas.schemas import CampaignCreate, CampaignResponse
from app.utils.auth import get_current_user

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


@router.get("/", response_model=list[CampaignResponse])
def list_campaigns(db: Client = Depends(get_db)):
    """List all public active campaigns."""
    result = db.table("campaigns").select("*").eq("status", "active").eq("is_private", False).order("created_at", desc=True).execute()
    return result.data


@router.get("/me", response_model=list[CampaignResponse])
def get_my_campaigns(
    user_id: str = Depends(get_current_user), 
    db: Client = Depends(get_db)
):
    """List campaigns created by the current user."""
    result = db.table("campaigns").select("*").eq("creator_id", user_id).order("created_at", desc=True).execute()
    return result.data


@router.get("/{campaign_id}", response_model=CampaignResponse)
def get_campaign(campaign_id: str, db: Client = Depends(get_db)):
    result = db.table("campaigns").select("*").eq("id", campaign_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return result.data[0]


@router.post("/", response_model=CampaignResponse, status_code=201)
def create_campaign(
    payload: CampaignCreate, 
    user_id: str = Depends(get_current_user),
    db: Client = Depends(get_db)
):
    """Create a new campaign. Requires authentication."""
    data = payload.model_dump(mode="json", exclude_none=True)
    data["creator_id"] = user_id
    
    result = db.table("campaigns").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create campaign")
    return result.data[0]
