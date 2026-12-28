from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from datetime import datetime
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user
from app.core.security import check_prompt_injection

router = APIRouter()

@router.get("")
async def get_daily_briefing(current_user: dict = Depends(get_current_user)):
    print(f"DEBUG: Daily Briefing requested by {current_user.get('email')}")
    # User context for personalization
    age = current_user.get("age", 30)
    gender = current_user.get("gender", "unknown")
    location = current_user.get("location", "India")
    conditions = current_user.get("conditions", [])

    # C-8 FIX: Sanitize user-derived fields before injecting into AI prompt
    check_prompt_injection(str(location))
    if conditions:
        check_prompt_injection(' '.join(str(c) for c in conditions))
    
    today = datetime.now()
    is_monday = today.weekday() == 0
    date_str = today.strftime("%B %d, %Y")
    
    prompt = f"""You are a comprehensive Personal Health AI Assistant for MediScan AI — India's leading AI health platform.
Today's Date: {date_str}
User Profile: {age} year old {gender}, living in {location}.
Existing conditions: {', '.join(conditions) or 'None'}
Day of week: {'Monday' if is_monday else 'Weekday'}

Generate a COMPREHENSIVE DAILY HEALTH BRIEFING with ALL 7 categories below.
Return ONLY valid JSON — no markdown, no extra text.

{{
  "date": "{date_str}",
  "is_monday": {str(is_monday).lower()},
  "news": [
    {{
      "category": "Breaking|Seasonal|Regional|Vaccine|Lifestyle|Research|Ayurvedic",
      "priority": "High|Medium|Low",
      "title": "Clear, specific headline",
      "summary": "2-3 sentences: what happened, why it matters to Indians",
      "action": "Specific actionable step the user should take",
      "source": "WHO|ICMR|AIIMS|MoHFW|CDC|State Health Dept",
      "indian_context": true,
      "emergency": false
    }}
  ],
  "vaccines": [
    {{
      "vaccine": "...",
      "for_who": "...",
      "due_window": "...",
      "where": "Government PHC / Jan Aushadhi / Apollo / Aarogya Kendra",
      "urgency": "high|medium|low",
      "free_govt": true
    }}
  ],
  "regional_alerts": [
    {{
      "type": "AQI|Outbreak|Water|Weather",
      "alert": "...",
      "location": "{location}",
      "severity": "high|moderate|info",
      "action": "..."
    }}
  ],
  "daily_tip": {{
    "tip": "Evidence-based daily tip relevant for Indians",
    "actionable_step": "One specific thing to do today",
    "category": "Nutrition|Exercise|Sleep|Hydration|Mental"
  }},
  "weekly_outlook": [],
  "research_highlights": [
    {{
      "title": "Recent research finding",
      "summary": "Plain language explanation",
      "source": "Journal/Institution",
      "relevance_to_india": "..."
    }}
  ],
  "ayurvedic_tip": {{
    "remedy": "Traditional remedy or tip",
    "for": "What condition or season it helps with",
    "how_to": "How to use it",
    "caution": "Any safety note"
  }}
}}

CRITICAL REQUIREMENTS:
- news array MUST have 8-10 items total
- Cover all 7 categories: Breaking, Seasonal, Regional, Vaccine, Lifestyle, Research, Ayurvedic
- At least 3 items must be India-specific (indian_context: true)
- Seasonal context for {date_str}: June = Monsoon onset — prioritize Dengue, Malaria, Typhoid, Leptospirosis alerts
- Sort news by priority: High first, then Medium, then Low
- emergency: true ONLY for active disease outbreaks or severe AQI alerts
- weekly_outlook: Provide 3-4 bullet points ONLY if is_monday is true, else return []
- research_highlights: 1-2 recent studies, Indian context preferred
- If user has existing conditions ({', '.join(conditions) or 'None'}), tailor at least 2 news items to those conditions
- All content medically sound, actionable, understandable without medical degree
"""

    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": prompt}
    ]
    
    try:
        response = await call_groq_ai(messages, max_tokens=3500)
        data = extract_json_from_text(response)
        return JSONResponse(data)
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"detail": str(e), "error": "BRIEFING_GENERATION_FAILED"}
        )
