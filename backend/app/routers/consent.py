# DPDP Act 2023 — Section 6: Consent Management
# Users must be able to grant and withdraw consent at any time.
# Withdrawal must be as easy as granting — DPDP Section 6(4)

import os
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from app.services.auth_service import get_current_user
from app.lib.supabase import get_supabase_admin
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

VALID_CONSENT_TYPES = [
    'symptom_processing',
    'report_storage',
    'ai_training',
    'marketing',
    'third_party_share',
    'telemedicine_share'
]

class ConsentGrantRequest(BaseModel):
    consent_type: str
    version: str = 'v1.0'

class ConsentWithdrawRequest(BaseModel):
    consent_type: str

@router.post('/grant')
async def grant_consent(
    req: ConsentGrantRequest,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    """DPDP Section 6: Record explicit consent with full audit trail."""
    if req.consent_type not in VALID_CONSENT_TYPES:
        raise HTTPException(status_code=400, detail=f'Invalid consent type. Valid types: {VALID_CONSENT_TYPES}')
    
    user_id = current_user.get('user_id') or current_user.get('sub')
    ip = request.client.host if request.client else 'unknown'
    user_agent = request.headers.get('user-agent', 'unknown')
    
    try:
        existing = get_supabase_admin().table('user_consents').select('id').eq('user_id', user_id).eq('consent_type', req.consent_type).eq('granted', True).is_('withdrawn_at', 'null').execute()
        
        if existing.data:
            return JSONResponse({'success': True, 'consent_id': existing.data[0]['id'], 'message': 'Consent already active'})
        
        result = get_supabase_admin().table('user_consents').insert({
            'user_id': user_id,
            'consent_type': req.consent_type,
            'granted': True,
            'consent_version': req.version,
            'ip_address': ip,
            'user_agent': user_agent,
            'withdrawn_at': None
        }).execute()
        
        consent_id = result.data[0]['id'] if result.data else None
        logger.info(f'Consent granted: user={user_id} type={req.consent_type} version={req.version}')
        return JSONResponse({'success': True, 'consent_id': consent_id})
    
    except Exception as e:
        logger.error(f'Consent grant error: {e}')
        raise HTTPException(status_code=500, detail='Failed to record consent')

@router.post('/withdraw')
async def withdraw_consent(
    req: ConsentWithdrawRequest,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    if req.consent_type not in VALID_CONSENT_TYPES:
        raise HTTPException(status_code=400, detail='Invalid consent type')
    
    REQUIRED_CONSENTS = ['symptom_processing', 'report_storage']
    if req.consent_type in REQUIRED_CONSENTS:
        raise HTTPException(status_code=400, detail=f'Cannot withdraw required consent: {req.consent_type}. To stop using this data, please delete your account.')
    
    user_id = current_user.get('user_id') or current_user.get('sub')
    
    try:
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc).isoformat()
        
        result = get_supabase_admin().table('user_consents').update({
            'withdrawn_at': now,
            'granted': False
        }).eq('user_id', user_id).eq('consent_type', req.consent_type).is_('withdrawn_at', 'null').execute()
        
        if not result.data:
            raise HTTPException(status_code=404, detail='No active consent found for this type')
        
        logger.info(f'Consent withdrawn: user={user_id} type={req.consent_type}')
        return JSONResponse({'success': True, 'message': f'Consent for {req.consent_type} withdrawn successfully'})
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f'Consent withdraw error: {e}')
        raise HTTPException(status_code=500, detail='Failed to withdraw consent')

@router.get('/status')
async def get_consent_status(
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get('user_id') or current_user.get('sub')
    
    try:
        result = get_supabase_admin().table('user_consents').select('consent_type, granted, granted_at, withdrawn_at, consent_version').eq('user_id', user_id).is_('withdrawn_at', 'null').eq('granted', True).execute()
        
        status = {ct: False for ct in VALID_CONSENT_TYPES}
        details = {}
        
        for row in (result.data or []):
            ct = row['consent_type']
            status[ct] = True
            details[ct] = {
                'granted': True,
                'granted_at': row.get('granted_at'),
                'version': row.get('consent_version', 'v1.0')
            }
        
        return JSONResponse({'status': status, 'details': details})
    
    except Exception as e:
        err_str = str(e).lower()
        if 'does not exist' in err_str or 'relation' in err_str or '42p01' in err_str:
            logger.warning('user_consents table missing — returning empty consent status.')
            status = {ct: False for ct in VALID_CONSENT_TYPES}
            return JSONResponse({'status': status, 'details': {}, 'warning': 'consent_table_missing'})
        logger.error(f'Consent status error: {e}')
        raise HTTPException(status_code=500, detail='Failed to fetch consent status')
