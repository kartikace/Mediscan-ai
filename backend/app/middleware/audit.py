# DPDP Act 2023 — Audit Trail Middleware
# Every sensitive action must be logged for compliance.
# audit_logs table is INSERT-only — no updates or deletes allowed.

import time
import logging
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

logger = logging.getLogger(__name__)

# Endpoints considered sensitive under DPDP Act
SENSITIVE_ENDPOINTS = {
    '/api/consent/grant': 'consent_grant',
    '/api/consent/withdraw': 'consent_withdraw',
    '/api/data/export': 'data_export',
    '/api/data/deletion-request': 'deletion_request',
    '/api/grievance/submit': 'grievance_submit',
    '/api/analyze/image': 'report_upload',
    '/api/analyze/text': 'report_upload',
    '/api/symptoms/assess': 'symptom_check',
    '/api/symptoms/chat': 'symptom_check',
    '/api/second-opinion/review': 'second_opinion',
    '/api/second-opinion/review-image': 'second_opinion',
    '/api/auth/register': 'user_register',
    '/api/auth/login': 'user_login',
}

class AuditMiddleware(BaseHTTPMiddleware):
    """DPDP Act 2023 compliance — logs sensitive actions to audit_logs table."""
    
    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        action = SENSITIVE_ENDPOINTS.get(path)
        
        # Only log sensitive endpoints
        if not action:
            return await call_next(request)
        
        start = time.time()
        ip = request.client.host if request.client else 'unknown'
        
        # Extract user_id from Authorization header (best effort, non-blocking)
        user_id = None
        try:
            auth_header = request.headers.get('authorization', '')
            if auth_header.startswith('Bearer '):
                from app.services.auth_service import decode_access_token
                token = auth_header.split(' ', 1)[1]
                payload = decode_access_token(token)
                if payload:
                    user_id = payload.get('user_id') or payload.get('sub')
        except Exception:
            pass
        
        response = await call_next(request)
        success = response.status_code < 400
        duration_ms = int((time.time() - start) * 1000)
        
        # Fire-and-forget log to Supabase
        try:
            from app.lib.supabase import supabase
            supabase.table('audit_logs').insert({
                'user_id': user_id,
                'action': action,
                'endpoint': path,
                'ip_address': ip,
                'user_agent': request.headers.get('user-agent', '')[:500],
                'success': success,
                'status_code': response.status_code,
                'duration_ms': duration_ms
            }).execute()
        except Exception as e:
            # Never let audit failure block the response
            logger.error(f'Audit log write failed: {e}')
        
        return response
