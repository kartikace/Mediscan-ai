from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user

router = APIRouter()

class VaccineScheduleRequest(BaseModel):
    age: int
    gender: str = "all"
    location: str = "India"

@router.get("/schedule")
async def vaccine_schedule_get(
    age: int = Query(default=25, ge=0, le=120),
    gender: str = Query(default="all"),
    location: str = Query(default="India"),
    current_user: dict = Depends(get_current_user)
):
    """GET version of vaccine schedule — accepts query params instead of body."""
    req = VaccineScheduleRequest(age=age, gender=gender, location=location)
    return await _generate_schedule(req)

@router.post("/schedule")
async def vaccine_schedule(req: VaccineScheduleRequest, current_user: dict = Depends(get_current_user)):
    return await _generate_schedule(req)

async def _generate_schedule(req: VaccineScheduleRequest):
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Generate a vaccination schedule for a {req.age}-year-old {req.gender} in {req.location}.
Follow India's National Immunization Schedule (NIS) and adult WHO guidelines.

Return ONLY valid JSON:
{{
  "age": {req.age},
  "gender": "{req.gender}",
  "location": "{req.location}",
  "due_now": [
    {{"vaccine": "name", "dose": "dose number", "reason": "why it's due now"}}
  ],
  "upcoming_6_months": [
    {{"vaccine": "name", "due_date": "when", "note": ""}}
  ],
  "completed_expected": [
    {{"vaccine": "name", "status": "should be completed by this age"}}
  ],
  "special_recommendations": ["any special vaccines for this profile"],
  "free_government": ["vaccines available free at govt health centers"],
  "disclaimer": "Consult your doctor to confirm vaccination status."
}}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=1500)
    return JSONResponse(extract_json_from_text(response))
