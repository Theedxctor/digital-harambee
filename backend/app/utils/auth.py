"""
FastAPI dependencies for Supabase Authentication.
Extracts the JWT from the Authorization header and verifies it with Supabase.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import Client

from app.database import get_db

security = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Client = Depends(get_db)
) -> str:
    """
    Validates the Bearer token via Supabase GoTrue.
    Returns the user's UUID (as a string) if valid.
    Raises 401 Unauthorized if invalid or expired.
    """
    token = credentials.credentials
    try:
        # get_user() validates the JWT against the Supabase auth server
        # If the token is invalid or expired, it raises an exception
        user_response = db.auth.get_user(token)
        if not user_response or not user_response.user:
            raise ValueError("No user found for token")
            
        return str(user_response.user.id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
