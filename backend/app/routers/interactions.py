from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user
from app.core.security import sanitize_input, check_injection, SAFE_INJECTION_RESPONSE
from app.core.ratelimit import limiter
import json

router = APIRouter()

class InteractionRequest(BaseModel):
    medicines: list[str]

@router.post("/check")
@limiter.limit("15/minute")
async def check_interactions(request: Request, req: InteractionRequest, current_user: dict = Depends(get_current_user)):
    if len(req.medicines) < 2:
        return JSONResponse({"message": "Please enter at least 2 medicines to check interactions", "interactions": []})
    if len(req.medicines) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 medicines can be checked at once")
    
    # Sanitize and injection-check each medicine name
    cleaned = [sanitize_input(m, max_length=100) for m in req.medicines if m.strip()]
    for med in cleaned:
        if check_injection(med):
            return JSONResponse({"response": SAFE_INJECTION_RESPONSE}, status_code=400)
    meds = ", ".join(cleaned)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT + "\nYou are an expert clinical pharmacist. Your task is to find ALL possible pairwise drug-drug interactions. NEVER ignore common interactions like NSAID + NSAID or Thyroid meds + Antacids/PPIs."},
        {"role": "user", "content": f"""Check ALL possible pairwise drug-drug interactions between these medicines: {meds}

Evaluate EVERY single pair. If interactions exist (e.g. increased bleeding risk, absorption issues, QT prolongation), you MUST list them.

Return ONLY valid JSON — use this exact schema:
{{
  "medicines_checked": {json.dumps(req.medicines)},
  "interactions": [
    {{
      "drugs": ["medicine1", "medicine2"],
      "severity": "minor|moderate|major|contraindicated",
      "interaction": "what happens when these are combined — plain English",
      "mechanism": "why this interaction happens (pharmacology)",
      "recommendation": "specific action to take / safer alternative / timing gap",
      "alternatives": ["safer alternative if available"]
    }}
  ],
  "safe_combinations": ["pairs that are safe together"],
  "safe_to_combine": false,
  "overall_risk": "low|moderate|high|critical",
  "summary": "1-2 sentence overall safety assessment",
  "disclaimer": "Always consult your pharmacist or doctor about drug interactions."
}}

List EVERY pairwise interaction. If absolutely no interactions exist, return an empty interactions array with safe_to_combine: true."""}
    ]
    response = await call_groq_ai(messages, max_tokens=2000)
    return JSONResponse(extract_json_from_text(response))

