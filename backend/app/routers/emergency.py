from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import detect_emergency
from app.core.ratelimit import limiter
from app.core.security import check_prompt_injection

router = APIRouter()

class TriageRequest(BaseModel):
    message: str = ""
    symptoms: str = ""  # frontend may send either field

EMERGENCY_PROTOCOLS = {
    "chest pain": {
        "condition": "Possible Cardiac Event",
        "first_aid": ["Call 108 immediately", "Help person sit or lie in comfortable position", "Loosen tight clothing", "If prescribed: give nitroglycerin sublingual", "Do NOT give aspirin unless doctor advised", "Monitor breathing", "Be ready to start CPR"],
        "numbers": {"ambulance": "108", "emergency": "112", "cardiac_helpline": "1800-180-1104"}
    },
    "can't breathe": {
        "condition": "Respiratory Emergency",
        "first_aid": ["Call 108 immediately", "Help person sit upright leaning slightly forward", "Loosen tight clothing around neck/chest", "If asthma: use rescue inhaler", "Open windows for fresh air", "Do NOT give food or water"],
        "numbers": {"ambulance": "108", "emergency": "112"}
    },
    "stroke": {
        "condition": "Possible Stroke - Use FAST test",
        "first_aid": ["FAST: Face drooping? Arm weakness? Speech slurred? Time to call 108!", "Call 108 immediately - time is critical", "Note exact time symptoms started", "Keep person calm and still", "Do NOT give food, water, or medicines", "Do NOT leave alone"],
        "numbers": {"ambulance": "108", "emergency": "112", "aiims": "011-26593308"}
    },
    "seizure": {
        "condition": "Seizure",
        "first_aid": ["Do NOT restrain the person", "Clear area of hard/sharp objects", "Cushion head gently", "Turn person on side after convulsions stop (recovery position)", "Time the seizure", "Call 108 if seizure lasts >5 minutes or if first seizure"],
        "numbers": {"ambulance": "108", "emergency": "112"}
    },
    "default": {
        "condition": "Medical Emergency",
        "first_aid": ["Call 108 (Ambulance) or 112 (Emergency) immediately", "Stay with the person", "Keep them calm and still", "Note time symptoms started", "Do NOT give food or water", "Follow dispatcher instructions"],
        "numbers": {"ambulance": "108", "emergency": "112", "aiims": "011-26593308", "poison_control": "1800-116-117"}
    }
}

@router.post("/check")
@limiter.limit("30/minute")
async def emergency_triage(request: Request, req: TriageRequest):
    # Support both 'message' and 'symptoms' fields from frontend
    text = req.message or req.symptoms
    # C-8 FIX: Block prompt injection before sending to AI
    check_prompt_injection(text)
    is_emergency = detect_emergency(text)
    
    if not is_emergency:
        return JSONResponse({"is_emergency": False, "urgency": "routine"})
    
    # Match specific emergency type
    lower = text.lower()
    protocol = EMERGENCY_PROTOCOLS["default"]
    
    # Keyword groups for better protocol matching
    cardiac_keys = ["chest pain", "chest pressure", "heart attack", "chest tightness"]
    resp_keys = ["can't breathe", "cannot breathe", "difficulty breathing", "trouble breathing", "breathing issue", "shortness of breath", "short of breath", "breathless", "gasping", "saans lene", "saans phul", "saans nahi", "choking"]
    stroke_keys = ["stroke", "paralysis", "face drooping", "arm weakness", "slurred speech"]
    seizure_keys = ["seizure", "fits", "convulsion"]

    if any(k in lower for k in cardiac_keys):
        protocol = EMERGENCY_PROTOCOLS["chest pain"]
    elif any(k in lower for k in resp_keys):
        protocol = EMERGENCY_PROTOCOLS["can't breathe"]
    elif any(k in lower for k in stroke_keys):
        protocol = EMERGENCY_PROTOCOLS["stroke"]
    elif any(k in lower for k in seizure_keys):
        protocol = EMERGENCY_PROTOCOLS["seizure"]
    
    return JSONResponse({
        "is_emergency": True,
        "urgency": "emergency",
        "condition": protocol["condition"],
        "first_aid_steps": protocol["first_aid"],
        "emergency_numbers": protocol["numbers"],
        "message": "🚨 This appears to be a medical emergency. Call emergency services immediately."
    })
