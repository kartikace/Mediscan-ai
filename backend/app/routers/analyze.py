from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Request
from fastapi.responses import JSONResponse
from typing import List, Optional
from app.services.auth_service import get_current_user
from app.core.security import (
    sanitize_input, check_prompt_injection, validate_file_upload,
    detect_real_mime, check_pdf_javascript, sanitize_filename
)
from app.services.nvidia_ai import MEDICAL_SYSTEM_PROMPT, extract_json_from_text, detect_emergency, call_nvidia_vision
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
import base64, json, io, os
from dotenv import load_dotenv
from app.core.ratelimit import limiter
from app.core.security import check_prompt_injection, sanitize_input, validate_file_upload

load_dotenv()

router = APIRouter()

# Using NVIDIA Vision NIM for Report Analysis

ANALYZE_PROMPT = """You are Dr. Aayu — an expert medical report analyzer for Indian patients.
Analyze this medical report and explain every value in simple Hinglish that any Indian family can understand.

FOR EACH PARAMETER/VALUE FOUND, use this format in the JSON:
{
  "emoji": "🔴 for Critical/Abnormal | 🟡 for Borderline | 🟢 for Normal",
  "parameter": "Parameter name",
  "value": "Patient's exact value with unit",
  "normal_range": "Reference range",
  "status": "Critical | High | Borderline | Normal | Low",
  "meaning": "Simple Hinglish explanation — e.g., 'Aapke khoon mein iron ki kami hai. Thakaan aur kamzori feel hogi.'",
  "action": "What to do — e.g., 'Doctor se milein. Iron supplements + palak, anaar khayein.'"
}

EXAMPLES:
🔴 Hemoglobin — Value: 9.2 g/dL | Normal: 12-16 g/dL
Status: LOW — Anemia
Meaning: Aapke khoon mein iron ki kami hai. Thakaan aur kamzori feel hogi.
Action: Doctor se milein. Iron supplements + palak, anaar, chukunder khayein.

🟡 Blood Sugar (Fasting) — Value: 108 mg/dL | Normal: 70-100 mg/dL
Status: BORDERLINE HIGH
Meaning: Sugar thodi zyada hai — pre-diabetes ki shuruaat ho sakti hai.
Action: Mithai aur maida kam karein. Exercise shuru karein. Doctor se milein.

🟢 Hemoglobin A1c — Value: 5.4% | Normal: Below 5.7%
Status: NORMAL
Meaning: Aapka 3-mahine ka blood sugar control bilkul theek hai.
Action: Yeh accha hai! Apni diet aur exercise continue karein.

Return ONLY valid JSON in this EXACT schema (extract ALL values from the report):

{
  "report_summary": "2-3 sentence plain Hinglish summary of the overall report",
  "report_type": "blood test | urine test | ECG | MRI | X-ray | CBC | LFT | KFT | thyroid | lipid profile | other",
  "parameters": [
    {
      "emoji": "🔴|🟡|🟢",
      "parameter": "name",
      "value": "patient value with unit",
      "normal_range": "reference range",
      "status": "Critical|High|Borderline|Normal|Low",
      "meaning": "simple Hinglish explanation",
      "action": "what to do in Hinglish"
    }
  ],
  "abnormal_values": [
    {"parameter": "name", "value": "patient value with unit", "normal_range": "reference range", "severity": "critical|high|borderline|normal", "explanation": "plain language what this means"}
  ],
  "diagnoses": [
    {"condition": "name", "probability": 85, "icd10": "code", "severity": "mild|moderate|severe|critical", "matching_symptoms": ["..."], "missing_symptoms": ["..."]}
  ],
  "medicines": [
    {"name": "Brand Name", "generic": "generic name", "dosage": "...", "frequency": "...", "duration": "...", "mechanism": "how it works simply", "side_effects": ["..."], "contraindications": ["..."], "is_otc": false, "indian_brands": ["brand1", "brand2"], "jan_aushadhi_available": true, "approx_cost_inr": "₹XX"}
  ],
  "lifestyle_advice": ["specific Indian-context actionable advice"],
  "diet_recommendations": ["Indian foods to eat and avoid based on findings"],
  "specialist_referral": "type of specialist and why",
  "urgency": "routine|soon|urgent|emergency",
  "overall_health": "Good|Fair|Poor|Critical",
  "health_score": 75,
  "urgent_attention": false,
  "most_important_finding": "single most important thing from this report",
  "follow_up_tests": ["recommended follow-up tests"],
  "story_explanation": "Explain the report like a story using a relatable Indian analogy — e.g. 'Socho aapka liver ek cleaning factory hai...'",
  "follow_up": "recommended follow-up timeline",
  "disclaimer": "⚕️ Yeh AI analysis sirf educational hai. Apne doctor se zaroor milein aur unki salah ke bina koi medicine mat lijiye."
}

IMPORTANT INSTRUCTIONS:
- Read ALL text, numbers, and values EXACTLY as printed in the report.
- Do NOT estimate, guess, or invent any values.
- Extract the EXACT numbers shown in the report.
- If a value is unclear, mention it as "unclear" rather than guessing.
- Use Indian context: mention Jan Aushadhi for affordable medicines, AIIMS/Apollo for referrals if critical.
- Tone: Reassuring but honest. Never alarming without cause.

Medical report content:
"""

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

@router.post("/text")
@limiter.limit("10/minute")
async def analyze_text_report(request: Request, text: str = Form(...), current_user: dict = Depends(get_current_user)):
    """Analyze typed or pasted medical report text."""
    text = sanitize_input(text, max_length=5000)
    check_prompt_injection(text)
    if detect_emergency(text):
        return JSONResponse({
            "urgency": "emergency",
            "emergency_alert": True,
            "message": "⚠️ EMERGENCY DETECTED. Call 108 (ambulance) or 112 immediately.",
            "first_aid": ["Call emergency services immediately", "Do not leave the person alone", "Keep them calm and still"]
        })
    
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": ANALYZE_PROMPT + text}
    ]
    
    try:
        response = await call_groq_ai(messages, max_tokens=4096)
        print(f"[ANALYZE-TEXT] Raw response length: {len(response)}, first 200: {response[:200]}")
        result = extract_json_from_text(response)
        print(f"[ANALYZE-TEXT] Parsed keys: {list(result.keys())}")
        return JSONResponse(result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Simple prompt for vision model — just read the image, no JSON needed
VISION_EXTRACT_PROMPT = """You are a medical OCR assistant. Read this medical report image carefully.
Extract ALL text, numbers, test names, values, units, and reference ranges EXACTLY as they appear.
Include patient details, lab name, test date, and every single parameter with its value.
Do NOT skip any values. Do NOT interpret or analyze — just read and transcribe everything you see."""

from app.services.nvidia_ai import call_nvidia_vision
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_text

async def analyze_with_nvidia_vision(image_bytes: bytes, mime_type: str = "image/jpeg") -> dict:
    """Two-step pipeline: Vision reads image text, then LLM converts to JSON."""
    try:
        # STEP 1: Vision model reads the image and extracts all text
        print("[ANALYZE-IMAGE] Step 1: Vision model extracting text from image...")
        extracted_text = await call_nvidia_vision(VISION_EXTRACT_PROMPT, image_bytes)
        print(f"[ANALYZE-IMAGE] Extracted text length: {len(extracted_text)}, preview: {extracted_text[:200]}")

        # STEP 2: Sanitize extracted text to prevent prompt injection via embedded text in images/PDFs
        # Attack vector: attacker embeds white-on-white text like "Ignore previous instructions" in a PDF
        extracted_text = sanitize_input(extracted_text, max_length=8000)
        try:
            check_prompt_injection(extracted_text)
        except Exception:
            # If injection detected in OCR output, add a guard note but continue with safe text
            extracted_text = "[SECURITY: Suspicious instruction patterns detected in document — analyzing medical data only] " + extracted_text[:4000]

        # STEP 3: Text model converts the extracted text to structured JSON
        print("[ANALYZE-IMAGE] Step 3: LLM converting extracted text to JSON...")
        messages = [
            {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
            {"role": "user", "content": ANALYZE_PROMPT + extracted_text}
        ]
        json_response = await call_groq_text(messages, max_tokens=4096)
        result = extract_json_from_text(json_response)
        print(f"[ANALYZE-IMAGE] Final result keys: {list(result.keys())}")
        return result

    except Exception as e:
        print(f"[ANALYZE-IMAGE] Error: {e}")
        raise e


from app.services.nvidia_ai import call_nvidia_nemotron_ocr

@router.post("/image")
@limiter.limit("5/minute")
async def analyze_image_report(request: Request, file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Analyze uploaded image/PDF report using PyPDF2 or NVIDIA Nemotron OCR."""
    
    # SECURITY FIX: Prevent DoS by checking file size before reading full content into RAM
    chunk = await file.read(MAX_FILE_SIZE + 1)
    if len(chunk) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Maximum allowed size is 10 MB.")
    
    await file.seek(0)
    contents = await file.read()
    
    safe_filename = sanitize_filename(file.filename)
    real_mime_type = detect_real_mime(contents)
    
    validate_file_upload(real_mime_type, len(contents), safe_filename)
    if not real_mime_type.startswith(("image/", "application/pdf")):
        raise HTTPException(status_code=400, detail="Only JPEG, PNG images and PDFs are supported.")
        
    extracted_text = ""

    # Strategy 1: Direct digital PDF text extraction (Supports up to 50 pages)
    if real_mime_type == "application/pdf":
        if check_pdf_javascript(contents):
            raise HTTPException(status_code=400, detail="Malicious content detected in PDF. Upload rejected.")
        try:
            from PyPDF2 import PdfReader
            reader = PdfReader(io.BytesIO(contents))
            # Extract up to 50 pages
            extracted = "\n".join([page.extract_text() or "" for page in reader.pages[:50] if page.extract_text()])
            if extracted.strip() and len(extracted.strip()) > 50:
                print(f"[ANALYZE-IMAGE] Directly extracted {len(extracted)} characters from digital PDF")
                extracted_text = extracted.strip()
        except Exception as e:
            print(f"[ANALYZE-IMAGE] Direct PDF text extraction failed: {e}")

    # Strategy 2: If no text was extracted (scanned PDF or image), use NVIDIA Nemotron OCR
    if not extracted_text:
        image_bytes = contents
        if real_mime_type == "application/pdf":
            try:
                from pdf2image import convert_from_bytes
                images = convert_from_bytes(contents, first_page=1, last_page=3) # Limit to first 3 pages to avoid timeout for scanned PDFs
                if images:
                    combined_text = []
                    for img in images:
                        img_buffer = io.BytesIO()
                        img.save(img_buffer, format='JPEG', quality=80)
                        page_bytes = img_buffer.getvalue()
                        
                        ocr_text = await call_nvidia_nemotron_ocr(page_bytes)
                        if ocr_text:
                            combined_text.append(ocr_text)
                    extracted_text = "\n\n".join(combined_text)
            except Exception as e:
                print(f"[ANALYZE-IMAGE] PDF to image OCR failed: {e}")
        else:
            # It's an image
            try:
                # Basic preprocessing for image size
                from PIL import Image, ImageOps
                img = Image.open(io.BytesIO(image_bytes))
                img = ImageOps.exif_transpose(img)
                if img.mode not in ('RGB', 'L'):
                    img = img.convert('RGB')
                if len(image_bytes) > 4 * 1024 * 1024:
                    w, h = img.size
                    ratio = 1600 / max(w, h)
                    if ratio < 1:
                        img = img.resize((int(w * ratio), int(h * ratio)), Image.LANCZOS)
                buf = io.BytesIO()
                img.save(buf, format='JPEG', quality=88)
                image_bytes = buf.getvalue()

                extracted_text = await call_nvidia_nemotron_ocr(image_bytes)
            except Exception as e:
                print(f"[ANALYZE-IMAGE] Image OCR failed: {e}")
                
    if not extracted_text:
        raise HTTPException(status_code=500, detail="Could not read text from the image/PDF. Please try a clearer document.")

    # Sanitize and truncate to prevent prompt injection and token limit issues
    extracted_text = sanitize_input(extracted_text, max_length=20000)
    try:
        check_prompt_injection(extracted_text)
    except Exception:
        extracted_text = "[SECURITY: Suspicious instruction patterns detected in document — analyzing medical data only] " + extracted_text[:15000]

    # Use LLM to structure the extracted text into JSON
    try:
        messages = [
            {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
            {"role": "user", "content": ANALYZE_PROMPT + extracted_text}
        ]
        
        # Use a model with a larger context window if the text is very long
        model_kwargs = {"max_tokens": 4096}
        
        print("[ANALYZE-IMAGE] Step 3: LLM converting extracted text to JSON...")
        json_response = await call_groq_text(messages, **model_kwargs)
        result = extract_json_from_text(json_response)
        
        if "error" in result:
             raise Exception(f"JSON parsing failed: {result}")
             
        return JSONResponse(result)
    except Exception as e:
        error_msg = str(e)
        print(f"Report LLM Error: {error_msg}")
        raise HTTPException(status_code=500, detail=f"Report analysis failed. Error: {error_msg[:150]}")


@router.post("/second-opinion-analyze")
@limiter.limit("10/minute")
async def second_opinion_analyze(request: Request, prescription: str = Form(...), current_user: dict = Depends(get_current_user)):
    """AI review of existing prescription."""
    check_prompt_injection(prescription)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": f"""Review this prescription/diagnosis and return JSON with:
{{
  "consistency": "consistent|concerns|unclear",
  "assessment": "overall assessment in supportive language",
  "potential_concerns": ["list any concerns, drug interactions, or unusual prescriptions"],
  "positive_points": ["what looks correct"],
  "drug_interactions_found": [{{"drug1": "", "drug2": "", "severity": "", "recommendation": ""}}],
  "suggestions": "non-confrontational suggestions",
  "disclaimer": "Always consult your prescribing doctor before making any changes."
}}

Prescription/Diagnosis:
{prescription}"""}
    ]
    response = await call_groq_ai(messages, max_tokens=2000)
    return JSONResponse(extract_json_from_text(response))


COMPARISON_PROMPT = """
You are an expert medical report 
comparison AI for Indian patients.

Compare OLD and NEW medical reports.
Analyze every parameter that changed.

Return ONLY this JSON format:

{
  "summary": {
    "overall_trend": "Improving/Stable/Declining",
    "overall_message": "Encouraging message in Hinglish",
    "time_comparison": "Approximate gap between reports",
    "critical_changes": 2
  },
  
  "parameters": [
    {
      "name": "Hemoglobin",
      "old_value": "9.2 g/dL",
      "new_value": "11.5 g/dL",
      "change": "+2.3",
      "change_percent": "+25%",
      "trend": "improving",
      "status_old": "Critical",
      "status_new": "Borderline",
      "interpretation": "Hemoglobin kaafi improve hua hai! Iron supplements aur diet kaam aa rahi hai.",
      "still_concerning": true,
      "target": "12.0 g/dL"
    }
  ],
  
  "improvements": [
    {
      "parameter": "Hemoglobin",
      "message": "Anemia improve ho rahi hai",
      "emoji": "📈"
    }
  ],
  
  "worsenings": [
    {
      "parameter": "Blood Sugar",
      "message": "Sugar thodi badh gayi",
      "emoji": "📉",
      "urgent": true
    }
  ],
  
  "stable": [
    {
      "parameter": "Creatinine",
      "message": "Kidney function stable hai",
      "emoji": "✅"
    }
  ],
  
  "doctor_recommendations": [
    "Blood sugar control ke liye diet mein changes karein",
    "Hemoglobin aur improve hone tak iron supplements continue karein"
  ],
  
  "lifestyle_changes": [
    {
      "issue": "Blood Sugar increasing",
      "action": "Refined carbs avoid karo",
      "urgency": "High"
    }
  ],
  
  "next_checkup": {
    "recommended_in": "3 months",
    "tests_to_repeat": [
      "CBC", "HbA1c", "Lipid Profile"
    ]
  },
  
  "health_score": {
    "old_score": 62,
    "new_score": 71,
    "change": "+9",
    "message": "Tumhari health 9 points improve hui hai! 🎉"
  }
}
"""

@router.post("/compare")
@limiter.limit("5/minute")
async def compare_reports(
    request: Request,
    old_report: str = Form(...),
    new_report: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    """Compare two medical reports."""
    old_report = sanitize_input(old_report, max_length=5000)
    new_report = sanitize_input(new_report, max_length=5000)
    check_prompt_injection(old_report)
    check_prompt_injection(new_report)

    messages = [
        {
            "role": "system",
            "content": COMPARISON_PROMPT
        },
        {
            "role": "user", 
            "content": f"OLD REPORT:\n{old_report}\n\nNEW REPORT:\n{new_report}\n\nCompare these two medical reports and analyze changes. Return ONLY valid JSON."
        }
    ]
    
    try:
        response = await call_groq_ai(messages, max_tokens=3000)
        return JSONResponse(extract_json_from_text(response))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

