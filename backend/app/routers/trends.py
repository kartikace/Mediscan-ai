from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from typing import List
from app.services.auth_service import get_current_user

router = APIRouter()

class TrendRequest(BaseModel):
    parameter: str
    values: List  # accepts List[float] or List[dict] from frontend
    unit: str = ""


class HealthRiskRequest(BaseModel):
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

@router.post("/analyze")
async def analyze_trend(req: TrendRequest, current_user: dict = Depends(get_current_user)):
    if len(req.values) < 2:
        return JSONResponse({"error": "Need at least 2 data points"})
    
    # Normalize values to [{date, value}] format regardless of input
    if req.values and isinstance(req.values[0], (int, float)):
        values_str = ", ".join([f"Point {i+1}: {v}" for i, v in enumerate(req.values)])
    else:
        values_str = ", ".join([f"{v.get('date','')}: {v.get('value', v)}" for v in req.values])
    
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Analyze this health trend for {req.parameter} ({req.unit}):
Data points: {values_str}

Return ONLY JSON:
{{
  "parameter": "{req.parameter}",
  "trend_direction": "improving|worsening|stable|fluctuating",
  "trend_severity": "normal|borderline|concerning|critical",
  "analysis": "2-3 sentence plain English analysis",
  "predicted_30_days": "predicted value in 30 days",
  "predicted_60_days": "predicted value in 60 days",
  "alert": "null or warning message if trend is concerning",
  "recommendations": ["specific actions to take"],
  "when_to_retest": "recommended retest timeline"
}}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=1000)
    return JSONResponse(extract_json_from_text(response))

@router.post("/risk-score")
async def calculate_risk(req: HealthRiskRequest, current_user: dict = Depends(get_current_user)):
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Calculate 10-year health risk scores for this patient:
Age: {req.age}, Gender: {req.gender}
BP: {req.systolic_bp}/{req.diastolic_bp} mmHg
Cholesterol: {req.total_cholesterol} mg/dL, HDL: {req.hdl_cholesterol} mg/dL
HbA1c: {req.hba1c}%, BMI: {req.bmi}
Smoker: {req.smoker}, Diabetic: {req.diabetic}

Return ONLY JSON:
{{
  "heart_attack_risk_10yr": 8.5,
  "stroke_risk_10yr": 5.2,
  "diabetes_risk_10yr": 12.0,
  "ckd_risk_10yr": 4.5,
  "overall_health_score": 72,
  "risk_level": "low|moderate|high|very_high",
  "top_risk_factors": ["..."],
  "prevention_steps": ["specific prevention steps"],
  "health_dimensions": {{
    "cardiovascular": 70,
    "metabolic": 65,
    "renal": 85,
    "hepatic": 80,
    "immunity": 75,
    "hormonal": 70,
    "mental": 80,
    "nutritional": 60
  }}
}}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=1500)
    return JSONResponse(extract_json_from_text(response))
