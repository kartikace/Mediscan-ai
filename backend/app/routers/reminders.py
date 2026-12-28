from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
from app.services.auth_service import get_current_user
from app.lib.supabase import supabase
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
import time
from app.core.security import check_prompt_injection

router = APIRouter()

class Reminder(BaseModel):
    id: Optional[str] = None
    medicine_name: str
    dosage: str
    time: str  # Format: "HH:MM"
    frequency: str # Daily, Weekly, etc.
    purpose: Optional[str] = ""
    is_active: bool = True

@router.get("")
@router.get("/")
async def get_reminders(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("sub")
    try:
        res = supabase.table("reminders").select("*").eq("user_id", user_id).execute()
        return res.data
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to fetch reminders")

@router.post("")
@router.post("/")
async def add_reminder(reminder: Reminder, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("sub")
    data = reminder.dict(exclude={"id"})
    data["user_id"] = user_id
    
    try:
        res = supabase.table("reminders").insert(data).execute()
        return res.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to add reminder")

@router.delete("/{reminder_id}")
async def delete_reminder(reminder_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("sub")
    try:
        supabase.table("reminders").delete().eq("id", reminder_id).eq("user_id", user_id).execute()
        return {"message": "Deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Delete failed")

@router.post("/ask-ai")
async def ask_about_medicine(medicine_name: str, question: str, current_user: dict = Depends(get_current_user)):
    """AI Counselor for medicine questions."""
    check_prompt_injection(medicine_name)
    check_prompt_injection(question)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT + "\nYou are an expert Pharmacologist helping a patient with their medication."},
        {"role": "user", "content": f"I am taking {medicine_name}. My question is: {question}\nProvide a concise, supportive, and clinically accurate response."}
    ]
    response = await call_groq_ai(messages, max_tokens=1000)
    return {"reply": response}
