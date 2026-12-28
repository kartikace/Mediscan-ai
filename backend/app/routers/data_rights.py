# DPDP Act 2023 — Section 11 & 12: Right to Access and Erasure

import os
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
from app.services.auth_service import get_current_user
from app.lib.supabase import supabase
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

class DeletionRequest(BaseModel):
    deletion_scope: List[str] = ['all']

@router.post('/deletion-request')
async def request_deletion(
    req: DeletionRequest,
    current_user: dict = Depends(get_current_user)
):
    """DPDP Section 12: Right to erasure of personal data.
       Data must be deleted within 30 days of request."""
    user_id = current_user.get('user_id') or current_user.get('sub')
    email = current_user.get('email', '')
    
    try:
        # Check for existing pending request
        existing = supabase.table('data_deletion_requests').select('id, status').eq('user_id', user_id).eq('status', 'pending').execute()
        if existing.data:
            return JSONResponse({'request_id': existing.data[0]['id'], 'estimated_days': 30, 'message': 'A deletion request is already pending'})
        
        result = supabase.table('data_deletion_requests').insert({
            'user_id': user_id,
            'status': 'pending',
            'deletion_scope': req.deletion_scope
        }).execute()
        
        request_id = result.data[0]['id'] if result.data else None
        logger.info(f'Deletion request created: user={user_id} scope={req.deletion_scope}')
        
        return JSONResponse({
            'success': True,
            'request_id': request_id,
            'estimated_days': 30,
            'message': 'Your deletion request has been received. We will process it within 30 days as required by DPDP Act 2023.'
        })
    
    except Exception as e:
        logger.error(f'Deletion request error: {e}')
        raise HTTPException(status_code=500, detail='Failed to submit deletion request')

@router.get('/export')
async def export_user_data(
    current_user: dict = Depends(get_current_user)
):
    """DPDP Section 11: Right to access — return all user data as JSON."""
    user_id = current_user.get('user_id') or current_user.get('sub')
    
    try:
        data_export = {'user_id': user_id, 'email': current_user.get('email'), 'exported_at': __import__('datetime').datetime.utcnow().isoformat()}
        
        # Consents
        consents = supabase.table('user_consents').select('*').eq('user_id', user_id).execute()
        data_export['consents'] = consents.data or []
        
        # Deletion requests
        deletions = supabase.table('data_deletion_requests').select('*').eq('user_id', user_id).execute()
        data_export['deletion_requests'] = deletions.data or []
        
        # Grievance tickets
        grievances = supabase.table('grievance_tickets').select('id, subject, description, status, created_at, resolved_at').eq('user_id', user_id).execute()
        data_export['grievance_tickets'] = grievances.data or []
        
        logger.info(f'Data export: user={user_id}')
        return JSONResponse({'success': True, 'data': data_export})
    
    except Exception as e:
        logger.error(f'Data export error: {e}')
        raise HTTPException(status_code=500, detail='Failed to export data')
