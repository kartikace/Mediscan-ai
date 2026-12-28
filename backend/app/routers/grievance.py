# DPDP Act 2023 — Section 13: Grievance Redressal
# Must respond within 30 days.

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.auth_service import get_current_user
from app.lib.supabase import supabase
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

class GrievanceRequest(BaseModel):
    subject: str
    description: str

@router.post('/submit')
async def submit_grievance(
    req: GrievanceRequest,
    current_user: dict = Depends(get_current_user)
):
    """DPDP Section 13: Grievance redressal within 30 days."""
    user_id = current_user.get('user_id') or current_user.get('sub')
    
    if len(req.subject.strip()) < 5:
        raise HTTPException(status_code=400, detail='Subject too short')
    if len(req.description.strip()) < 20:
        raise HTTPException(status_code=400, detail='Description too short (min 20 chars)')
    
    try:
        result = supabase.table('grievance_tickets').insert({
            'user_id': user_id,
            'subject': req.subject.strip(),
            'description': req.description.strip(),
            'status': 'open'
        }).execute()
        
        ticket_id = result.data[0]['id'] if result.data else None
        logger.info(f'Grievance submitted: user={user_id} ticket={ticket_id}')
        
        return JSONResponse({
            'success': True,
            'ticket_id': ticket_id,
            'message': 'Your grievance has been received. We will respond within 30 days as required by DPDP Act 2023.',
            'grievance_officer': 'MediScan AI Team',
            'contact': 'Mediscanai1107@gmail.com'
        })
    
    except Exception as e:
        logger.error(f'Grievance submit error: {e}')
        raise HTTPException(status_code=500, detail='Failed to submit grievance')

@router.get('/status')
async def get_grievance_status(
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user.get('user_id') or current_user.get('sub')
    try:
        result = supabase.table('grievance_tickets').select('id, subject, status, created_at, resolved_at').eq('user_id', user_id).order('created_at', desc=True).execute()
        return JSONResponse({'tickets': result.data or []})
    except Exception as e:
        logger.error(f'Grievance status error: {e}')
        raise HTTPException(status_code=500, detail='Failed to fetch grievances')
