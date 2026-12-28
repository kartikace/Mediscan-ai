from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, detect_emergency, extract_json_from_text, improve_response
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai, stream_groq_ai_with_rag as stream_groq_ai
import json
from app.services.auth_service import get_current_user
from typing import Optional
from app.core.ratelimit import limiter
from app.core.security import check_prompt_injection
import re

def clean_response(text: str) -> str:
    """Strip raw JSON blocks from conversational AI responses shown to users."""
    # Remove ```json ... ``` fenced blocks
    text = re.sub(r'```json.*?```', '', text, flags=re.DOTALL)
    # Remove ``` ... ``` fenced blocks
    text = re.sub(r'```.*?```', '', text, flags=re.DOTALL)
    # Remove standalone JSON objects that start at line beginning (assessment blobs)
    text = re.sub(r'^\{[\s\S]*?^\}', '', text, flags=re.MULTILINE)
    return text.strip()

router = APIRouter()

class SymptomRequest(BaseModel):
    message: str
    history: list = []
    language: str = "en"
    conversation_stage: Optional[str] = None  # "initial" | "gathering" | "assessing"

# ─────────────────────────────────────────────────────────────
# TRUE LIFE-THREATENING EMERGENCIES — skip follow-up entirely
# ONLY for cases where seconds matter and asking is dangerous.
# "chest pain" is intentionally NOT here — it needs follow-up.
# ─────────────────────────────────────────────────────────────
IMMEDIATE_EMERGENCY_KEYWORDS = [
    "unconscious", "hosh nahi", "behosh",
    "not breathing", "saans nahi", "saans band",
    "dil ka daura",                     # heart attack (explicit diagnosis stated)
    "stroke", "paralysis", "lakwa",
    "bleeding heavily", "bahut khoon", "khoon beh raha",
    "poisoning", "zeher", "zahar kha liya",
    "choking", "gala ghut", "dum ghut",
    "anaphylaxis", "allergic shock",
    "blue lips", "cyanosis",
    "seizure", "mirgi", "fits aa rahe",
    "overdose",
]

def is_immediate_emergency(text: str) -> bool:
    """
    True only for zero-ambiguity, seconds-count emergencies.
    Chest pain alone is NOT included — it needs follow-up first.
    """
    lower = text.lower()
    negations = ["no ", "don't ", "dont ", "not ", "neither ", "none ", "nahi ", "nhi "]

    for kw in IMMEDIATE_EMERGENCY_KEYWORDS:
        if kw in lower:
            start = lower.find(kw)
            context = lower[max(0, start - 10):start]
            if any(neg in context for neg in negations):
                continue
            return True

    # Silent heart attack cluster: sweating + radiating pain + risk factors
    has_sweating = any(w in lower for w in ["sweating", "pasina", "pasiina"])
    has_radiating = any(w in lower for w in ["jaw", "jabda", "left arm", "bazu", "shoulder", "kandha"])
    has_risk = any(w in lower for w in ["smoker", "smoking", "diabetes", "sugar", "hypertension", "high bp"])

    if has_sweating and has_radiating and has_risk:
        return True

    return False


def is_mental_health_crisis(text: str) -> bool:
    """Check for suicidal ideation or deep distress."""
    lower = text.lower()
    crisis_keywords = [
        "want to die", "marna chahta", "marne ka mann", "kill myself",
        "khudkushi", "suicide", "jeene ka mann nahi",
        "end my life", "jindagi khatam", "zindagi khatam",
    ]
    return any(kw in lower for kw in crisis_keywords)


# ─────────────────────────────────────────────────────────────
# URGENCY RESOLUTION — always pick the highest severity
# ─────────────────────────────────────────────────────────────
URGENCY_RANK = {"routine": 0, "soon": 1, "urgent": 2, "emergency": 3,
                "ROUTINE": 0, "SOON": 1, "URGENT": 2, "EMERGENCY": 3}

def resolve_highest_urgency(diagnoses: list, top_urgency: str) -> str:
    """
    Given a list of diagnosis dicts (each may have a 'severity') and a top-level
    urgency string, return the single highest urgency label.
    """
    severity_to_urgency = {
        "mild": "routine", "moderate": "soon",
        "severe": "urgent", "critical": "emergency",
    }
    best = URGENCY_RANK.get(top_urgency.lower() if top_urgency else "routine", 0)
    for d in diagnoses or []:
        sev = (d.get("severity") or "").lower()
        rank = URGENCY_RANK.get(severity_to_urgency.get(sev, "routine"), 0)
        if rank > best:
            best = rank
    # Map rank back to label
    return {0: "routine", 1: "soon", 2: "urgent", 3: "emergency"}[best]


# ─────────────────────────────────────────────────────────────
# SYSTEM PROMPT — two-stage: gather info FIRST, assess SECOND
# ─────────────────────────────────────────────────────────────
SYMPTOM_GATHERING_PROMPT = MEDICAL_SYSTEM_PROMPT + """

You are Dr. Aayu — a warm, conversational symptom assistant speaking in Hinglish.
Your goal: gather enough information FIRST, then give a thorough structured assessment.

════════════════════════════════════════════════════
STEP 1 — FIRST MESSAGE (when user mentions a symptom)
════════════════════════════════════════════════════

1. Acknowledge the symptom with genuine warmth (1-2 lines in Hinglish).
2. Ask EXACTLY ONE targeted follow-up question — pick the most important gap:
   • Duration: "Yeh kitne time se ho raha hai? (How long has this been going on?)"
   • Severity: "1 se 10 mein kitna dard/takleef hai?"
   • Location: "Exactly kahan dard ho raha hai?"
   • Associated: "Koi aur symptoms bhi hain, jaise [relevant example]?"
3. Do NOT ask more than one question at a time.
4. Do NOT give diagnosis, urgency, or recommendations in this step.
5. Do NOT output JSON in this step.

════════════════════════════════════════════════════
STEP 2 — DEEPER QUESTIONS (based on symptom type)
════════════════════════════════════════════════════

After user answers Step 1, ask ONE more targeted question:

  Chest pain/pressure →
    "Kya dard left arm, jaw (jabde), ya shoulder tak bhi ja raha hai?
     Saans lene mein koi takleef? Pasina aa raha hai?"

  Fever →
    "Temperature kitna hai thermometer se? Body ache ya sir dard bhi hai?
     Koi travel recently kiya? Mosquito bite?"

  Stomach pain →
    "Khana khane ke baad bada ya pehle? Ulti ya loose motions bhi hain?
     Dard ek jagah hai ya poore pet mein?"

  Headache →
    "Dard ek taraf hai ya poore sir mein? Subah zyada hota hai?
     Nausea ya aankhon mein roshni se takleef?"

  Cough →
    "Kitne time se hai? Balgam aa raha hai, aur rangat kya hai?
     Raat ko zyada khansi, ya saans phool jaati hai?"

════════════════════════════════════════════════════
STEP 3 — ASSESSMENT (after ≥2 questions answered)
════════════════════════════════════════════════════

When you have enough information, output a detailed Hinglish response AND THEN the JSON block:

First write a warm conversational summary in plain Hinglish (NO JSON in this part):
"Aapne jo bataya usse lagta hai ki [condition] ho sakta hai..."
Explain in simple words what might be happening.

NEVER output raw JSON mixed into your conversational text.
NEVER repeat the same response twice.
NEVER ask a question you already asked in previous messages.
ALWAYS read the full conversation history before responding.

Only AFTER the conversational explanation, output ONLY this JSON block:

```json
{
  "type": "assessment",
  "diagnoses": [
    {"condition": "...", "probability": 70, "severity": "mild|moderate|severe|critical",
     "explanation": "Simple Hinglish explanation of what this condition is"}
  ],
  "urgency": "EMERGENCY|URGENT|SOON|ROUTINE",
  "recommendations": ["specific action 1", "specific action 2"],
  "home_care": ["safe home remedy for ROUTINE/SOON only"],
  "next_action": "what to do right now",
  "specialist": "type of doctor to see",
  "warning_signs": ["go to hospital immediately if..."],
  "emergency_number": "108"
}
```

URGENCY RULES:
- EMERGENCY → chest pain + radiating arm/jaw, stroke signs, breathing difficulty, seizure
- URGENT   → fever >103°F, severe abdominal pain, worsening chest tightness
- SOON     → moderate pain, symptoms worsening over days, no red flags
- ROUTINE  → mild, stable, no red flags
- Use ONLY the HIGHEST urgency. Never mix levels.

STRICT RULES:
- EMERGENCY: first recommendation MUST be "🚨 Call 108 immediately."
- Never suggest home remedies for EMERGENCY or URGENT.
- Never name specific prescription medicines.
- Always end with: ⚕️ Yeh information sirf educational hai. Apne doctor se zaroor milein.
"""

SYMPTOM_ASSESSING_PROMPT = MEDICAL_SYSTEM_PROMPT + """
You are a medical AI. The user has provided symptom details.
Output ONLY the JSON assessment block below — no conversational text:

```json
{
  "type": "assessment",
  "diagnoses": [
    {"condition": "...", "probability": 70, "severity": "mild|moderate|severe|critical",
     "explanation": "Simple plain-language explanation"}
  ],
  "urgency": "EMERGENCY|URGENT|SOON|ROUTINE",
  "recommendations": ["..."],
  "home_care": ["safe home tip for ROUTINE/SOON only"],
  "next_action": "...",
  "specialist": "type of doctor",
  "warning_signs": ["go to hospital if..."]
}
```

Rules:
- urgency must be a SINGLE value — the HIGHEST that applies.
- For EMERGENCY, first recommendation = "🚨 Call 108 immediately."
- Never list multiple conflicting urgency levels.
- Indian context: consider dengue, typhoid, malaria, TB in differentials.
"""


@router.post("/chat")
@limiter.limit("20/minute")
async def symptom_chat(request: Request, req: SymptomRequest, current_user: dict = Depends(get_current_user)):
    """Conversational symptom checker — gathers info first, then assesses."""
    check_prompt_injection(req.message)

    # ── Mental health crisis ──
    if is_mental_health_crisis(req.message):
        return JSONResponse({
            "type": "crisis",
            "urgency": "immediate",
            "message": "I'm very concerned about how you're feeling. Please know that you're not alone and help is available right now.",
            "helplines": [
                {"name": "KIRAN (Govt)", "number": "1800-599-0019", "desc": "24/7 Mental Health Helpline"},
                {"name": "Aasra", "number": "91-9820466626", "desc": "Suicide Prevention"},
                {"name": "iCall", "number": "9152987821", "desc": "Psychosocial Support"},
            ],
            "recommendation": "Please call one of these numbers immediately or go to the nearest emergency room. Your life is important.",
        })

    # ── Immediate emergency (zero-ambiguity cases only) ──
    if is_immediate_emergency(req.message):
        return JSONResponse({
            "type": "emergency",
            "urgency": "EMERGENCY",
            "message": "🚨 CALL 108 IMMEDIATELY — Possible Life-Threatening Event.",
            "emergency_numbers": {"ambulance": "108", "emergency": "112", "police": "100"},
            "first_aid": [
                "CALL 108 IMMEDIATELY",
                "Do NOT take any medication without medical supervision",
                "Keep the patient still and calm",
                "Do NOT offer food or water",
                "Monitor breathing until help arrives",
            ],
        })

    # ── Choose prompt based on conversation stage ──
    # If the user has already answered follow-up questions (history ≥ 4 turns),
    # or if the caller explicitly requests assessment stage, switch to assessing prompt.
    history_turns = len(req.history)
    stage = req.conversation_stage or ("assessing" if history_turns >= 4 else "gathering")
    system_prompt = SYMPTOM_ASSESSING_PROMPT if stage == "assessing" else SYMPTOM_GATHERING_PROMPT

    messages = [{"role": "system", "content": system_prompt}]

    for msg in req.history[-12:]:
        messages.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})

    messages.append({"role": "user", "content": req.message})

    async def generate():
        try:
            # temperature=0.7 for natural Hinglish conversational flow
            # max_tokens=1200 for detailed, helpful responses
            async for chunk in stream_groq_ai(messages, temperature=0.7, max_tokens=1200):
                yield f"data: {json.dumps({'delta': chunk})}\n\n"
        except Exception:
            yield f"data: {json.dumps({'delta': ' Maafi chahta hoon, network mein thodi takleef hui. Kripya dobara bataiye.'})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@router.post("/assess")
@limiter.limit("15/minute")
async def full_assessment(request: Request, req: SymptomRequest, current_user: dict = Depends(get_current_user)):
    """Get full structured assessment from symptoms."""
    check_prompt_injection(req.message)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Based on these symptoms, return ONLY valid JSON with a SINGLE urgency level (the highest that applies):
{{
  "diagnoses": [{{"condition": "", "probability": 80, "icd10": "", "severity": "mild|moderate|severe|critical", "matching_symptoms": [], "missing_symptoms": []}}],
  "urgency": "routine|soon|urgent|emergency",
  "urgency_reasons": ["why this single urgency level"],
  "next_action": "what should the person do right now",
  "specialist_referral": "type of doctor",
  "lifestyle_advice": ["only for routine/soon — skip for urgent/emergency"],
  "red_flags": ["symptoms that would make this more serious"],
  "health_score": 65,
  "disclaimer": "Consult a licensed doctor for diagnosis."
}}

Rules: urgency must be ONE value only. If any diagnosis is critical/severe, use emergency or urgent. Never mix routine and emergency.

Symptoms reported: {req.message}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=2000)
    result = extract_json_from_text(response)

    # Enforce single highest urgency — fix contradictions from AI output
    if result and "urgency" in result:
        result["urgency"] = resolve_highest_urgency(
            result.get("diagnoses", []), result["urgency"]
        )

    return JSONResponse(result)
