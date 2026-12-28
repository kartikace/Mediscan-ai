from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from typing import List
from app.services.auth_service import get_current_user
from app.core.security import check_prompt_injection

router = APIRouter()

class FingerprintRequest(BaseModel):
    age: int
    gender: str
    systolic_bp: float = 120
    diastolic_bp: float = 80
    total_cholesterol: float = 180
    hdl_cholesterol: float = 50
    hba1c: float = 5.5
    bmi: float = 23
    smoker: bool = False
    diabetic: bool = False

@router.post("/generate")
async def generate_fingerprint(req: FingerprintRequest, current_user: dict = Depends(get_current_user)):
    # C-8 FIX: Sanitize string inputs before injecting into AI prompt
    check_prompt_injection(req.gender)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Generate a comprehensive Health Fingerprint for:
Age: {req.age}, Gender: {req.gender}
BP: {req.systolic_bp}/{req.diastolic_bp} mmHg
Cholesterol: {req.total_cholesterol} mg/dL, HDL: {req.hdl_cholesterol} mg/dL
HbA1c: {req.hba1c}%, BMI: {req.bmi}
Smoker: {req.smoker}, Diabetic: {req.diabetic}

Return ONLY valid JSON:
{{
  "overall_health_score": 72,
  "health_dimensions": {{
    "cardiovascular": 70,
    "metabolic": 65,
    "renal": 85,
    "hepatic": 80,
    "immunity": 75,
    "hormonal": 70,
    "mental": 80,
    "nutritional": 60
  }},
  "dimension_insights": {{
    "cardiovascular": "explanation of cardiovascular score",
    "metabolic": "explanation",
    "renal": "explanation",
    "hepatic": "explanation",
    "immunity": "explanation",
    "hormonal": "explanation",
    "mental": "explanation",
    "nutritional": "explanation"
  }},
  "heart_attack_risk_10yr": 8.5,
  "stroke_risk_10yr": 5.2,
  "diabetes_risk_10yr": 12.0,
  "ckd_risk_10yr": 4.5,
  "risk_level": "low|moderate|high|very_high",
  "top_strengths": ["what this person is doing well"],
  "top_improvements": ["top 3 areas to improve"],
  "badges_earned": ["Heart Hero", "Kidney Guardian"],
  "personalized_plan": ["specific 30-day action items"],
  "disclaimer": "This fingerprint is AI-generated. Consult a doctor for clinical validation."
}}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=2000)
    return JSONResponse(extract_json_from_text(response))
