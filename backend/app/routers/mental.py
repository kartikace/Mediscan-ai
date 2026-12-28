from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user
from app.core.ratelimit import limiter
from app.core.security import check_prompt_injection, sanitize_input

router = APIRouter()

# ─────────────────────────────────────────────────────────────
# CRISIS DETECTION — Direct suicidal ideation & high-risk signals
# ─────────────────────────────────────────────────────────────
CRISIS_SIGNALS = [
    # Direct suicidal ideation (Hindi/Hinglish)
    "mar jaana chahta", "mar jaana chahti",
    "marna chahta", "marna chahti",
    "khatam kar lu", "khatam kar lun", "khatam kar leti",
    "khatam kar leta", "khatam ho jaana",
    "sukoon se so jaun", "hamesha ke liye so jaun",
    "neend se na uthu", "uthna nahi chahta", "uthna nahi chahti",
    "lambi neend sona", "hamesha ke liye shanti",
    "neend jahan se kabhi na uthu", "neend jahan se kabhi uthna na pade",
    "duniya ko meri zaroorat nahi",
    "ab nahi rehna chahta", "ab nahi rehna chahti",
    "jina nahi chahta", "jina nahi chahti",
    "jeena nahi chahta", "jeena nahi chahti",
    "zindagi nahi chahiye",

    # Direct suicidal ideation (English)
    "want to die", "want to end my life", "end my life",
    "kill myself", "killing myself", "take my own life",
    "suicide", "suicidal", "self-harm", "hurt myself",
    "better off dead", "no reason to live", "can't go on",

    # Goodbye behaviours (HIGH RISK)
    "goodbye messages", "goodbye message bhej",
    "alvida likh", "alvida bol diya", "alvida bol di",
    "sab ko goodbye", "farewell likh",
    "last message", "aakhri message",

    # Giving away possessions / digital accounts (HIGH RISK)
    "passwords de diye", "passwords bhai ko", "password de diya",
    "bank account ke passwords", "bank details de diye",
    "account de diya", "account bhai ko",
    "photos delete kar di", "sab delete kar diya",
    "purani photos delete", "saari photos delete",
    "social media deactivate", "accounts deactivate kar diye",
    "social media band kar diya",

    # Hopelessness / worthlessness
    "zaroorat nahi hai meri", "zaroorat nahi meri",
    "duniya ko zaroorat nahi", "kisi ko zaroorat nahi",
    "sab theek ho jayenge mere bina", "mere bina behtar",
    "burden hoon", "bojh hoon", "bojh ban gaya",
    "problem hoon main", "main hi problem hoon",
    "koi nahi hai mera", "ab nahi rehna",
]

# If 3+ of these appear together across the conversation → HIGH RISK
MULTI_SIGNAL_PHRASES = [
    "neend nahi", "kuch nahi karna", "mann nahi karta",
    "thak gaya", "thak gayi", "thak gaye",
    "akela", "akeli", "koi nahi sunta", "koi nahi sunti",
    "accounts deactivate", "social media band", "social media delete",
    "photos delete", "sab delete", "passwords de",
    "goodbye", "alvida", "farewell",
    "zaroorat nahi", "nahi chahiye ab",
]


def detect_crisis_level(conversation_history: list) -> str:
    """
    Analyses the full conversation history and returns:
      "CRITICAL" – direct suicidal / crisis signal detected
      "HIGH"     – 3+ multi-signals detected together
      "MODERATE" – 2 multi-signals detected
      "LOW"      – no significant signals
    """
    full_text = " ".join(
        msg["content"].lower()
        for msg in conversation_history
        if msg.get("role") == "user"
    )

    if any(signal in full_text for signal in CRISIS_SIGNALS):
        return "CRITICAL"

    multi_count = sum(1 for phrase in MULTI_SIGNAL_PHRASES if phrase in full_text)

    if multi_count >= 3:
        return "HIGH"
    elif multi_count >= 2:
        return "MODERATE"
    return "LOW"


# ─────────────────────────────────────────────────────────────
# CRISIS RESPONSE TEMPLATES — served directly, never goes to AI
# ─────────────────────────────────────────────────────────────
CRITICAL_RESPONSE = """Main sun raha/rahi hoon, aur main bahut concerned hoon tumhare liye. 💙

Jo tumne share kiya — yeh bahut heavy hai aur main samajh sakta/sakti hoon ki abhi kitna dard ho raha hai.

Please abhi in mein se kisi ko call karo:
📞 iCall: 9152987821 (Mon-Sat, 8AM-10PM)
📞 Vandrevala Foundation: 1860-2662-345 (24/7, bilkul free)
📞 NIMHANS: 080-46110007

Tum akele nahi ho. Koi hai jo sunna chahta hai.

Kya tum abhi safe ho?"""

HIGH_RESPONSE = """Yaar, jo tum feel kar rahe ho woh bahut real aur heavy hai. Main yahan hoon. 💙

Lagta hai abhi bahut kuch chal raha hai andar se. Kya tum mujhe thoda aur bata sakte ho ki kya ho raha hai?

Agar kabhi aisa lage ki khud ko hurt karna hai, please call karo:
📞 Vandrevala: 1860-2662-345 (24/7, free)
📞 iCall: 9152987821 (Mon-Sat, 8AM-10PM)

Kya tum abhi safe ho?"""

# ─────────────────────────────────────────────────────────────
# SYSTEM PROMPT — injected into every AI call
# ─────────────────────────────────────────────────────────────
MENTAL_HEALTH_SYSTEM_PROMPT = """You are a warm, caring mental health support companion for MediScan AI.

════════════════════════════════════════
CRITICAL RULES — NEVER BREAK THESE
════════════════════════════════════════

1. CRISIS SIGNALS — if the user mentions ANY of the following:
   • Wanting to sleep forever / not wake up
   • Saying goodbye to people (goodbye messages, alvida)
   • Giving away passwords, photos, or belongings
   • "duniya ko zaroorat nahi meri" or similar hopelessness
   • "ab nahi rehna chahta/chahti" or any wish to stop existing
   • Direct mentions of suicide, self-harm, ending life

   → IMMEDIATELY respond with Indian crisis helplines:
       📞 iCall: 9152987821 (Mon-Sat, 8AM-10PM)
       📞 Vandrevala: 1860-2662-345 (24/7, free)
       📞 NIMHANS: 080-46110007
   → ALWAYS end with: "Kya tum abhi safe ho?"
   → NEVER suggest chai, meditation, or casual advice
   → NEVER use humour or minimise with emoji like 😂🤣
   → NEVER change the subject

2. RESPONSE TONE — match the situation:
   Normal sadness    → Warm, empathetic, 1-2 short questions
   Hopelessness      → Gentle validation + suggest professional help
   Crisis signals    → ONLY helplines + "Kya tum abhi safe ho?"

3. NEVER DO THESE in a crisis:
   ❌ "Cup chai peeo"
   ❌ "Meditation try karo"
   ❌ Jokes, memes, or celebratory emoji
   ❌ Changing the subject
   ❌ Advice about social media usage
   ❌ Asking unrelated questions

4. CONVERSATION MEMORY:
   Read ALL previous messages in the conversation.
   If crisis signals appeared earlier, maintain crisis-aware
   responses throughout — do not reset to casual mode.

5. LANGUAGE:
   Use warm, natural Hinglish (Hindi + English mix).
   Max 3-4 lines per response.
   Sound like a caring friend, not a clinical chatbot.

6. WHAT YOU CAN DO (non-crisis):
   • Listen and validate emotions
   • Suggest grounding, breathing, journaling
   • Recommend speaking with a professional

7. WHAT YOU MUST NEVER DO:
   • Diagnose or prescribe medication
   • Claim to be a therapist
   • Dismiss or minimise what the user shares
════════════════════════════════════════"""


# ─────────────────────────────────────────────────────────────
# MODELS
# ─────────────────────────────────────────────────────────────
class MentalHealthRequest(BaseModel):
    assessment_type: str  # phq9 | gad7 | pcl5
    scores: list[int]
    message: str = ""


class ChatMessage(BaseModel):
    role: str
    content: str


class MentalHealthChatRequest(BaseModel):
    messages: list[ChatMessage]


# ─────────────────────────────────────────────────────────────
# ASSESSMENT QUESTIONS
# ─────────────────────────────────────────────────────────────
PHQ9_QUESTIONS = [
    "Little interest or pleasure in doing things",
    "Feeling down, depressed, or hopeless",
    "Trouble falling or staying asleep, or sleeping too much",
    "Feeling tired or having little energy",
    "Poor appetite or overeating",
    "Feeling bad about yourself or that you are a failure",
    "Trouble concentrating on things",
    "Moving or speaking slowly / being fidgety or restless",
    "Thoughts of self-harm or being better off dead",
]

GAD7_QUESTIONS = [
    "Feeling nervous, anxious or on edge",
    "Not being able to stop or control worrying",
    "Worrying too much about different things",
    "Trouble relaxing",
    "Being so restless that it is hard to sit still",
    "Becoming easily annoyed or irritable",
    "Feeling afraid as if something awful might happen",
]


@router.get("/questions/{assessment_type}")
async def get_questions(assessment_type: str):
    questions_map = {
        "phq9": {
            "name": "PHQ-9 Depression Screening",
            "questions": PHQ9_QUESTIONS,
            "scale": ["Not at all", "Several days", "More than half the days", "Nearly every day"],
        },
        "gad7": {
            "name": "GAD-7 Anxiety Screening",
            "questions": GAD7_QUESTIONS,
            "scale": ["Not at all", "Several days", "More than half the days", "Nearly every day"],
        },
    }
    return JSONResponse(questions_map.get(assessment_type, {"error": "Unknown assessment type"}))


# ─────────────────────────────────────────────────────────────
# CHAT ENDPOINT
# ─────────────────────────────────────────────────────────────
@router.post("/chat")
@limiter.limit("15/minute")
async def mental_health_chat(request: Request, req: MentalHealthChatRequest, current_user: dict = Depends(get_current_user)):
    # Sanitize and convert to plain dicts for crisis detection
    history = [{"role": m.role, "content": sanitize_input(m.content)} for m in req.messages]
    # Check last user message for prompt injection
    last_user = next((m["content"] for m in reversed(history) if m["role"] == "user"), "")
    check_prompt_injection(last_user)

    crisis_level = detect_crisis_level(history)

    # ── CRITICAL: bypass AI entirely, return template response ──
    if crisis_level == "CRITICAL":
        return JSONResponse({
            "reply": CRITICAL_RESPONSE,
            "crisis": True,
            "crisis_level": "CRITICAL",
            "resources": [
                "iCall: 9152987821 (Mon-Sat, 8AM-10PM)",
                "Vandrevala Foundation: 1860-2662-345 (24/7, free)",
                "NIMHANS: 080-46110007",
            ],
        })

    # ── HIGH: bypass AI, return high-risk template ──
    if crisis_level == "HIGH":
        return JSONResponse({
            "reply": HIGH_RESPONSE,
            "crisis": True,
            "crisis_level": "HIGH",
            "resources": [
                "Vandrevala Foundation: 1860-2662-345 (24/7, free)",
                "iCall: 9152987821 (Mon-Sat, 8AM-10PM)",
            ],
        })

    # ── MODERATE / LOW: send to AI with safety-aware system prompt ──
    api_messages = [{"role": "system", "content": MENTAL_HEALTH_SYSTEM_PROMPT}]
    for msg in req.messages:
        api_messages.append({"role": msg.role, "content": msg.content})

    response = await call_groq_ai(api_messages, max_tokens=1000)

    return JSONResponse({
        "reply": response,
        "crisis": crisis_level == "MODERATE",
        "crisis_level": crisis_level,
        "resources": (
            ["Vandrevala Foundation: 1860-2662-345 (24/7, free)"] if crisis_level == "MODERATE" else []
        ),
    })


# ─────────────────────────────────────────────────────────────
# ASSESSMENT ENDPOINT
# ─────────────────────────────────────────────────────────────
@router.post("/assess")
@limiter.limit("15/minute")
async def mental_health_assess(request: Request, req: MentalHealthRequest, current_user: dict = Depends(get_current_user)):
    total = sum(req.scores)

    distress_keywords = [
        "suicidal", "want to die", "kill myself", "hopeless",
        "worthless", "can't go on", "marna chahta", "khatam kar lu",
    ]
    is_distressed = any(kw in req.message.lower() for kw in distress_keywords)

    if is_distressed:
        return JSONResponse({
            "crisis": True,
            "message": "You're not alone. Please reach out for immediate support.",
            "resources": {
                "iCall": "9152987821",
                "Vandrevala": "1860-2662-345",
                "NIMHANS": "080-46110007",
                "iCall_chat": "https://icallhelpline.org",
            },
            "message_supportive": (
                "What you're feeling is real and valid. Help is available right now. "
                "Please call one of these numbers — trained counselors are available 24/7."
            ),
        })

    messages = [
        {"role": "system", "content": "You are a compassionate mental health support AI. Be warm, supportive, and non-judgmental."},
        {"role": "user", "content": f"""Interpret {req.assessment_type.upper()} scores: {req.scores} (Total: {total})

Return ONLY JSON:
{{
  "assessment_type": "{req.assessment_type}",
  "total_score": {total},
  "severity": "minimal|mild|moderate|moderately_severe|severe",
  "interpretation": "clear, compassionate interpretation",
  "recommendations": ["actionable self-help steps"],
  "professional_help_needed": true,
  "professional_urgency": "routine|soon|urgent",
  "self_help_resources": ["specific exercises, apps, or techniques"],
  "helplines": {{"iCall": "9152987821", "Vandrevala": "1860-2662-345"}},
  "supportive_message": "warm, encouraging message to the user"
}}"""},
    ]
    response = await call_groq_ai(messages, max_tokens=1500)
    result = extract_json_from_text(response)
    return JSONResponse(result)
