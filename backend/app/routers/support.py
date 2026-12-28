from fastapi import APIRouter, Request, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
import json
import logging

from app.services.groq_ai import stream_groq_ai
from app.services.auth_service import get_current_user
from app.core.security import check_prompt_injection

logger = logging.getLogger(__name__)

router = APIRouter()

SUPPORT_SYSTEM_PROMPT = """You are MediScan Support, a helpful and polite AI assistant that helps users manage their MediScan AI accounts.

You can help users with:
- Viewing and updating their personal profile (name, age, gender, location)
- Managing family member profiles (add, edit, remove members)
- Understanding their current subscription plan
- Account security settings (password change, 2FA info)
- Data privacy controls (download their data, delete account)
- Notification preferences (health alerts, reminders)

Platform context:
- MediScan AI stores data securely on Supabase with RLS
- Users have rights to access, correct, and delete their data (DPDP Act 2023)
- Free plan: 1 family member, 5 report scans/month
- Pro plan (₹199/month): 3 family members, unlimited scans
- Family plan (₹399/month): unlimited members, all features
- Clinic plan (₹1999/month): multi-user, clinic dashboard

Guidelines:
- Always be polite, clear, and concise.
- For sensitive actions like account deletion, always confirm with the user twice.
- Never ask for passwords or sensitive credentials.
- If user wants to upgrade/downgrade plan, guide them to the billing section.
- For technical issues, suggest contacting support@mediscan.ai.
- Respond in the same language the user uses (Hindi, English, or Hinglish).
- Keep responses short and action-oriented.
- Always end sensitive account actions with: "Is there anything else I can help you with regarding your account?"
"""

class ChatRequest(BaseModel):
    message: str
    history: List[Dict[str, str]] = []

@router.post("/chat")
async def support_chat(request: ChatRequest, current_user: dict = Depends(get_current_user)):
    # C-8 FIX: Block prompt injection before sending to AI
    check_prompt_injection(request.message)
    messages = [{"role": "system", "content": SUPPORT_SYSTEM_PROMPT}]
    
    # Process history to ensure alternating roles (Gemma requirement)
    for msg in request.history[-6:]:
        # If the last message was the same role, skip or merge. 
        # But specifically, the problem is system followed by assistant.
        # Gemma requires system -> user -> assistant. 
        # So we can just prepend the first assistant message content into the system prompt or omit the first assistant message if there's no preceding user message.
        if msg["role"] == "assistant" and len(messages) == 1:
             # Skip initial assistant greeting if there's no preceding user message
             continue
        messages.append({"role": msg["role"], "content": msg["content"]})
        
    messages.append({"role": "user", "content": request.message})

    async def event_generator():
        try:
            async for chunk in stream_groq_ai(messages, temperature=0.3, max_tokens=1000):
                yield f"data: {json.dumps({'delta': chunk})}\n\n"
        except Exception as e:
            logger.error(f"Support chat streaming error: {e}")
            yield f"data: {json.dumps({'delta': ' Maafi chahta hoon, support assistant se judne mein takleef hui. Kripya thodi der baad koshish karein ya support@mediscan.ai par sampark karein.'})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
