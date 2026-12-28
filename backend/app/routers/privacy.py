# DPDP Act 2023 — Privacy Notice Endpoint (Public)

from fastapi import APIRouter, Query
from fastapi.responses import JSONResponse
from app.lib.supabase import supabase
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get('/latest')
async def get_latest_privacy_notice(
    lang: str = Query('en', description='Language code: en, hi, mr')
):
    """DPDP Section 5: Privacy notice must be available in user's language.
       This endpoint is PUBLIC — no auth required."""
    try:
        # Try requested language first
        result = supabase.table('privacy_notices').select('*').eq('language', lang).order('effective_date', desc=True).limit(1).execute()
        
        # Fallback to English
        if not result.data:
            result = supabase.table('privacy_notices').select('*').eq('language', 'en').order('effective_date', desc=True).limit(1).execute()
        
        if not result.data:
            # Return embedded default if DB is empty
            return JSONResponse({
                'version': 'v1.0',
                'language': 'en',
                'effective_date': '2024-01-01',
                'content': 'MediScan AI Privacy Notice v1.0 — Please contact Mediscanai1107@gmail.com for full notice.'
            })
        
        return JSONResponse(result.data[0])
    
    except Exception as e:
        logger.error(f'Privacy notice error: {e}')
        return JSONResponse({'version': 'v1.0', 'language': 'en', 'content': 'Privacy notice temporarily unavailable.'})
