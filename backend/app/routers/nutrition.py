from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from typing import List, Dict
from app.services.auth_service import get_current_user
from app.lib.supabase import supabase
from app.core.ratelimit import limiter
from app.core.security import sanitize_input, check_injection, SAFE_INJECTION_RESPONSE

router = APIRouter()

class NutritionRequest(BaseModel):
    condition: str
    age: int = 30
    diet_type: str = "Vegetarian"  # Vegetarian | Non-Vegetarian | Eggetarian
    custom_preference: str = ""

class MealPlanRequest(BaseModel):
    condition: str

class SaveLogRequest(BaseModel):
    date: str
    meals: Dict[str, List[dict]]
    water_intake: int
    macros: Dict[str, float]
    target_calories: int

@router.post("/plan")
@limiter.limit("20/minute")
async def nutrition_plan(request: Request, req: NutritionRequest, current_user: dict = Depends(get_current_user)):
    condition = sanitize_input(req.condition)
    custom_pref = sanitize_input(req.custom_preference)
    # Prompt injection guard
    if check_injection(condition) or check_injection(custom_pref):
        return JSONResponse({"response": SAFE_INJECTION_RESPONSE}, status_code=400)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Create a detailed nutrition plan for {condition}
Patient age: {req.age}
Diet Type: {req.diet_type}
Custom Preferences/Restrictions: {custom_pref or 'None'}

INDIAN FOOD FOCUS (mandatory):
- Use ONLY Indian food names and dishes (no generic 'salad' or 'sandwich')
- Include options from North Indian, South Indian, Bengali, or Gujarati cuisine
- Budget-friendly: options under ₹100/day per meal where possible
- Use seasonal Indian produce (e.g., sarson saag in winter, aam panna in summer)
- Mention Indian superfoods: methi, karela, amla, haldi (turmeric), ajwain, jeera
- Add Ayurvedic additions where relevant (e.g., ashwagandha, triphala, giloy)
- Street food healthy alternatives: poha, upma, sprouts chaat, roasted makhana

Return ONLY valid JSON:
{{
  "condition": "{req.condition}",
  "summary": "2-sentence nutrition philosophy for this condition considering {req.diet_type} diet — in Hinglish",
  "recommended_foods": ["Indian food 1 with reason", "Indian food 2 with reason"],
  "foods_to_avoid": ["avoid1 with reason", "avoid2 with reason"],
  "meal_plan": {{
    "breakfast": "detailed {req.diet_type} Indian breakfast with quantities",
    "mid_morning": "Indian snack suggestion with cost estimate",
    "lunch": "detailed {req.diet_type} Indian lunch with dal/sabzi/roti details",
    "evening_snack": "Indian evening snack under ₹30",
    "dinner": "light {req.diet_type} Indian dinner"
  }},
  "key_nutrients": ["nutrient: why it matters + best Indian source"],
  "indian_superfoods": ["superfood: how to use it for this condition"],
  "ayurvedic_tips": ["traditional Indian remedy with instructions"],
  "hydration": "water/fluid recommendations including nariyal paani, nimbu paani etc.",
  "calorie_target": "daily calorie range",
  "budget_tip": "how to eat healthy for this condition under ₹100/day",
  "disclaimer": "Apne registered dietitian ya doctor se milein personalized advice ke liye."
}}"""}
    ]
    response = await call_groq_ai(messages, temperature=0.1, max_tokens=2000)
    return JSONResponse(extract_json_from_text(response))

@router.post("/meal-plan")
@limiter.limit("20/minute")
async def meal_plan(request: Request, req: MealPlanRequest, current_user: dict = Depends(get_current_user)):
    condition = sanitize_input(req.condition)
    # Prompt injection guard
    if check_injection(condition):
        return JSONResponse({"response": SAFE_INJECTION_RESPONSE}, status_code=400)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Create a 7-day Indian meal plan for {condition}.

INDIAN FOOD FOCUS (mandatory):
- Use only Indian dish names (dal makhani, khichdi, poha, idli, upma, sabzi etc.)
- Rotate regional cuisines: North Indian (Mon/Thu), South Indian (Tue/Fri), Bengali/Gujarati (Wed/Sat)
- Budget-friendly: under ₹150/day total
- Include seasonal Indian vegetables and fruits
- Mention specific Indian superfoods relevant to {condition}: methi, karela, amla, haldi, lauki
- Street food healthy alternatives: roasted makhana, sprouts chaat, coconut water
- Add one Ayurvedic morning ritual per day (e.g., haldi doodh, amla juice, jeera water)

Return JSON:
{{
  "condition": "{req.condition}",
  "weekly_plan": [
    {{
      "day": "Monday",
      "cuisine_theme": "North Indian",
      "morning_ritual": "Ayurvedic morning drink",
      "breakfast": "Indian breakfast with quantity",
      "mid_morning": "healthy Indian snack",
      "lunch": "dal + sabzi + roti/rice",
      "evening": "evening snack under ₹20",
      "dinner": "light Indian dinner",
      "estimated_cost": "₹XX"
    }}
  ],
  "shopping_list": ["ingredient with approximate price"],
  "meal_prep_tips": ["Indian kitchen tip"],
  "weekly_budget": "total estimated cost for the week",
  "superfoods_used": ["superfood: why included for {condition}"]
}}"""}
    ]
    response = await call_groq_ai(messages, temperature=0.1, max_tokens=2500)
    return JSONResponse(extract_json_from_text(response))

@router.get("/log")
async def get_nutrition_log(date: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("sub")
    try:
        res = supabase.table("nutrition_logs").select("*").eq("user_id", user_id).eq("date", date).execute()
        if res.data:
            return res.data[0]
        return None
    except Exception as e:
        print(f"Error fetching nutrition log: {e}")
        return None

@router.post("/log")
async def save_nutrition_log(req: SaveLogRequest, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("sub")
    payload = {
        "user_id": user_id,
        "date": req.date,
        "meals": req.meals,
        "water_intake": req.water_intake,
        "macros": req.macros,
        "target_calories": req.target_calories
    }
    try:
        res = supabase.table("nutrition_logs").upsert(payload, on_conflict="user_id,date").execute()
        return res.data[0] if res.data else {}
    except Exception as e:
        print(f"Error saving nutrition log: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to save log: {str(e)}")

@router.get("/streak")
async def get_nutrition_streak(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("sub")
    try:
        res = supabase.table("nutrition_logs").select("date").eq("user_id", user_id).order("date", desc=True).limit(30).execute()
        return res.data or []
    except Exception as e:
        print(f"Error fetching streak: {e}")
        return []
