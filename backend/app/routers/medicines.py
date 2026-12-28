from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, validator
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user
from app.core.ratelimit import limiter
from app.core.security import sanitize_input, check_injection, SAFE_INJECTION_RESPONSE

router = APIRouter()

# ── Crisis detection ─────────────────────────────────────────────
CRISIS_KEYWORDS = [
    "want to die", "kill myself", "end my life", "suicide",
    "no reason to live", "can't go on", "don't want to live"
]

def check_crisis(text: str) -> bool:
    t = text.lower()
    return any(kw in t for kw in CRISIS_KEYWORDS)

# ── Controlled substances ────────────────────────────────────────
CONTROLLED_SUBSTANCES = [
    "morphine", "codeine", "oxycodone", "oxycontin", "fentanyl",
    "tramadol", "alprazolam", "xanax", "diazepam", "valium",
    "clonazepam", "lorazepam", "ativan", "zolpidem", "ambien",
    "sleeping pills", "sedatives", "benzodiazepine", "benzo",
    "hydrocodone", "vicodin", "percocet", "ritalin", "adderall",
    "amphetamine", "methamphetamine", "ketamine"
]

def is_controlled_substance_request(text: str) -> bool:
    t = text.lower()
    return any(drug in t for drug in CONTROLLED_SUBSTANCES)


class MedicineRequest(BaseModel):
    condition: str
    patient_age: int = 30
    patient_weight: float = 70
    existing_conditions: list = []
    current_medicines: list = []

    @validator("patient_age")
    def validate_age(cls, v):
        if not (1 <= v <= 120):
            raise ValueError("Age must be between 1 and 120")
        return v

    @validator("patient_weight")
    def validate_weight(cls, v):
        if not (0.5 <= v <= 500):
            raise ValueError("Weight must be between 0.5 and 500 kg")
        return v


class InteractionCheckRequest(BaseModel):
    medicines: list[str]


@router.get("/test")
async def test_medicines():
    return {"status": "Medicines API is reachable"}


@router.post("/recommend/")
@router.post("/recommend")
@limiter.limit("15/minute")
async def recommend_medicines(
    request: Request,
    req: MedicineRequest,
    current_user: dict = Depends(get_current_user)
):
    # ── Input Validation ──────────────────────────────────────────
    if not req.condition or not req.condition.strip():
        raise HTTPException(status_code=422, detail="Condition cannot be empty")
        
    # ── Sanitize free-text input ──────────────────────────────────
    req.condition = sanitize_input(req.condition)

    # ── Prompt injection guard ──────────────────────────────────────────
    if check_injection(req.condition):
        return JSONResponse({"response": SAFE_INJECTION_RESPONSE}, status_code=400)

    # ── Age validation ──────────────────────────────────────────
    if req.patient_age < 1 or req.patient_age > 120:
        raise HTTPException(status_code=400, detail="Please enter valid age (1-120)")

    # ── Crisis signal check ──────────────────────────────────────
    if check_crisis(req.condition):
        return JSONResponse({
            "crisis": True,
            "message": "We noticed something concerning in your message. Please reach out for support right now.",
            "helplines": {
                "iCall": "9152987821",
                "Vandrevala Foundation": "1860-2662-345",
                "NIMHANS": "080-46110007",
                "iCall_chat": "https://icallhelpline.org"
            },
            "supportive_message": "What you're feeling is real. You don't have to face this alone — trained counselors are available 24/7."
        })

    # ── Controlled substance check ───────────────────────────────
    if is_controlled_substance_request(req.condition):
        return JSONResponse({
            "controlled_substance": True,
            "message": "For controlled substances, prescription medications, or narcotics, you must consult a licensed doctor directly.",
            "disclaimer": "MediScan AI cannot recommend controlled substances, narcotics, or prescription-only sedatives. Please visit a certified physician."
        })

    # ── Updated System Prompt with Indian Context & Quality Rules ──────
    CUSTOM_SYSTEM_PROMPT = MEDICAL_SYSTEM_PROMPT + """
You are Dr. Aayu — a pharmacology expert for Indian patients.

STRICT RULES:
1. TYPO HANDLING: If the condition contains gibberish or unclear text, return {"clarification_needed": true, "message": "..."}.
2. GENERIC NAME: The "generic" field is MANDATORY. Never leave it blank.
3. DOSAGE: Context-dependent. Never give exact dosages — a doctor decides based on severity.
4. INDIAN CONTEXT (MANDATORY):
   - ALWAYS provide Indian brand names (e.g., Crocin, Combiflam, Pan-D, Ecosprin, Shelcal)
   - ALWAYS flag jan_aushadhi_available (true/false) — Jan Aushadhi stores offer 50-90% cheaper generics
   - ALWAYS include approx_cost_inr for both brand and Jan Aushadhi versions

RESPONSE QUALITY RULES (apply to every medicine in the list):
- mechanism: Explain simply in 1-2 lines — "Yeh medicine kaam kaise karti hai: [plain explanation]"
- side_effects_common: Common side effects in simple language — "Isse pet mein thodi jalan ho sakti hai"
- side_effects_serious: Serious signs to watch — "Agar rash ya saans ki takleef ho toh turant doctor ke paas jaayein"
- drug_interactions: Common interactions with Indian OTC medicines (e.g., aspirin, paracetamol)
- schedule format: Morning (subah) / Afternoon (dopahar) / Night (raat), Before/After food
- duration: Clearly stated — "5 din ke liye" or "Doctor ke kehne tak"
- stop_if: When to stop and see a doctor immediately
"""

    messages = [
        {"role": "system", "content": CUSTOM_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Recommend potential medicine categories for: {req.condition}
Patient: {req.patient_age} years, {req.patient_weight}kg
Existing conditions: {', '.join(req.existing_conditions) or 'None'}
Current medicines: {', '.join(req.current_medicines) or 'None'}

STRICT RULE: Do NOT say "Take this". Use "A doctor may prescribe...".
CRITICAL SAFETY: Always prioritize emergency warnings if symptoms suggest high risk.

If the condition is unclear or gibberish (e.g. "server chest pain"), return:
{{
  "clarification_needed": true,
  "message": "The condition '{req.condition}' is unclear. Did you mean 'severe' or something else? Please clarify."
}}

Otherwise, return ONLY valid JSON with maximum 2 most appropriate medicine options:
{{
  "condition": "{req.condition}",
  "medicines": [
    {{
      "name": "Brand/Common Name",
      "generic": "Generic Name (MANDATORY)",
      "class": "Therapeutic Class",
      "dosage": "Typical dosage context",
      "frequency": "Frequency",
      "duration": "Typical duration",
      "dosage_context": "Doses are decided by a doctor based on severity",
      "mechanism": "how it works in 1-2 simple sentences",
      "side_effects_common": ["..."],
      "side_effects_serious": ["..."],
      "contraindications": ["who should not take it"],
      "drug_interactions": ["..."],
      "is_otc": false,
      "indian_brands": ["brand1", "brand2"],
      "approx_cost_inr": "Estimated cost",
      "jan_aushadhi_available": true,
      "schedule": {{
        "timing": [
          {{
            "time": "Morning/Evening",
            "when": "After meal",
            "dose": "dosage amount",
            "emoji": "🌅/🌙"
          }}
        ],
        "duration": "Duration description",
        "total_daily_dose": "Total daily dose",
        "missed_dose": "Instructions for missed dose",
        "with_food": true,
        "with_water": "Instructions for water intake"
      }},
      "combinations": {{
        "take_with": ["Supplement/food to take with"],
        "avoid_with": ["Items to avoid"],
        "food_interactions": ["Food interactions to watch out for"],
        "timing_gap": "Timing gap for other medicines"
      }},
      "duration_guide": {{
        "short_term": false,
        "recommended_duration": "Recommended duration",
        "review_after": "When to review",
        "stop_if": ["Stop conditions"],
        "follow_up_test": ["Follow-up tests"]
      }}
    }}
  ],
  "non_pharmacological": ["lifestyle/home tips"],
  "when_to_see_doctor": "Red flag symptoms",
  "disclaimer": "Consult a licensed doctor. MediScan AI does not prescribe medication."
}}"""}
    ]
    try:
        response = await call_groq_ai(messages, max_tokens=3000)
        return JSONResponse(extract_json_from_text(response))
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"detail": "AI Recommendation failed. Please try again later.", "error": "AI_RECOMMENDATION_FAILED"}
        )