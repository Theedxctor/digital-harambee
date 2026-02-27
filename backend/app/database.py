"""
Database layer using supabase-py (HTTPS-based, works over IPv4).
No direct TCP connection to port 5432 needed.
"""

import os
import logging
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")  # service_role key for full access


@lru_cache(maxsize=1)
def get_supabase_client():
    """Return a cached Supabase client. Raises 503 if not configured."""
    from fastapi import HTTPException
    from supabase import create_client, Client

    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(
            status_code=503,
            detail=(
                "Supabase is not configured. "
                "Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env"
            ),
        )
    client: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
    logger.info("Supabase client created for %s", SUPABASE_URL)
    return client


def get_db():
    """
    FastAPI dependency — yields a Supabase client.
    Named 'get_db' for backward compatibility with router signatures.
    """
    yield get_supabase_client()
