from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user
from app.core.security import check_prompt_injection

router = APIRouter()

class ReportRequest(BaseModel):
    analysis_data: dict
    patient_name: str = "Patient"
    date: str = ""

class SecondOpinionRequest(BaseModel):
    prescription_text: str

@router.post("/generate-summary")
async def generate_report_summary(req: ReportRequest, current_user: dict = Depends(get_current_user)):
    """Generate a text summary for PDF export."""
    # C-8 FIX: Sanitize user-provided string fields
    check_prompt_injection(req.patient_name)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Create a clean, professional medical report summary for patient: {req.patient_name}.
Based on this analysis data:
{req.analysis_data}

Return a structured text report with sections:
1. Patient Summary
2. Key Findings
3. Diagnoses
4. Recommended Medicines
5. Lifestyle Advice
6. Follow-up Plan
7. Disclaimer

Format it clearly and professionally."""}
    ]
    response = await call_groq_ai(messages, max_tokens=2000)
    return JSONResponse({"summary": response, "patient_name": req.patient_name})
