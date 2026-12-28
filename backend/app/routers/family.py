from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from typing import List, Optional
from app.services.auth_service import get_current_user

router = APIRouter()

class FamilyMember(BaseModel):
    id: Optional[str] = None
    name: str
    age: int
    relation: str
    emoji: Optional[str] = "👤"
    score: Optional[int] = 75
    conditions: List[str] = []
    alerts: List[dict] = []
    last_report: Optional[str] = "No reports yet"
    dimensions: List[int] = [70, 70, 70, 70, 70, 70, 70, 70]

class FamilyInsightsRequest(BaseModel):
    members: List[FamilyMember]

from app.lib.supabase import supabase

@router.get("/")
async def get_family_members(current_user: dict = Depends(get_current_user)):
    # Fix #2/#8: Use UUID-based user_id, NOT email — prevents IDOR via email enumeration
    user_id = current_user.get("user_id") or current_user.get("sub")
    try:
        res = supabase.table("family_members").select("*").eq("user_id", user_id).order("created_at").execute()
        return res.data
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to fetch family members")

@router.post("/")
async def add_family_member(member: FamilyMember, current_user: dict = Depends(get_current_user)):
    # Fix #2/#8: Use UUID-based user_id
    user_id = current_user.get("user_id") or current_user.get("sub")
    member_data = member.dict(exclude={"id"})
    member_data["user_id"] = user_id
    
    try:
        res = supabase.table("family_members").insert(member_data).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to add family member")
        return res.data[0]
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to add family member")

@router.delete("/{member_id}")
async def delete_family_member(member_id: str, current_user: dict = Depends(get_current_user)):
    # Fix #2/#8: Use UUID-based user_id for ownership check
    user_id = current_user.get("user_id") or current_user.get("sub")
    try:
        supabase.table("family_members").delete().eq("id", member_id).eq("user_id", user_id).execute()
        return {"message": "Deleted successfully"}
    except Exception:
        raise HTTPException(status_code=500, detail="Delete failed")

@router.put("/{member_id}")
async def update_family_member(member_id: str, member: FamilyMember, current_user: dict = Depends(get_current_user)):
    # Fix #2/#8: Use UUID-based user_id for ownership check
    user_id = current_user.get("user_id") or current_user.get("sub")
    member_data = member.dict(exclude={"id"})
    try:
        res = supabase.table("family_members").update(member_data).eq("id", member_id).eq("user_id", user_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Member not found or unauthorized")
        return res.data[0]
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Update failed")

@router.post("/insights")
async def family_insights(req: FamilyInsightsRequest, current_user: dict = Depends(get_current_user)):
    member_summary = "\n".join([
        f"- {m.name} ({m.relation}, age {m.age}): {', '.join(m.conditions) or 'No conditions listed'}, Health Score: {m.score}"
        for m in req.members
    ])
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Analyze this family's collective health profile and generate family-wide insights:

{member_summary}

Return ONLY valid JSON:
{{
  "family_summary": "overall 2-sentence family health summary",
  "shared_risk_factors": ["risks that multiple members share"],
  "critical_alerts": ["urgent items requiring immediate attention"],
  "family_insights": [
    {{
      "insight": "specific observation about the family",
      "affected_members": ["member names"],
      "action": "recommended action"
    }}
  ],
  "shared_diet_recommendations": ["diet changes benefiting the whole family"],
  "collective_health_score": 70,
  "next_recommended_checkups": ["what each member should schedule"],
  "genetic_risk_notes": ["patterns suggesting genetic predispositions"],
  "disclaimer": "These are AI-generated insights. Consult a family physician for personalized advice."
}}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=2000)
    return JSONResponse(extract_json_from_text(response))
