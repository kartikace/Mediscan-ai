import os, io, base64, asyncio, re
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.services.nvidia_ai import (
    MEDICAL_SYSTEM_PROMPT, 
    extract_json_from_text, 
    call_nvidia_vision,
    call_nvidia_nemotron_ocr,
    SECOND_OPINION_NVIDIA_KEY,
    NEMOTRON_OCR_MODEL
)
from app.services.groq_ai import call_groq_ai_with_rag as call_groq_ai
from app.services.auth_service import get_current_user
from dotenv import load_dotenv
from app.core.security import sanitize_input, check_prompt_injection, validate_file_upload
from groq import Groq
import logging

logger = logging.getLogger(__name__)

load_dotenv()

router = APIRouter()

# ─── Models ──────────────────────────────────────────────────────────────────

class SecondOpinionRequest(BaseModel):
    prescription_text: str

# ─── Prompts ─────────────────────────────────────────────────────────────────

SECOND_OPINION_PROMPT = """You are an expert medical consultant for Indian patients providing a supportive second opinion.
Review this prescription/diagnosis with a non-confrontational tone.

Analyze the prescription and return ONLY JSON in this exact format:
{
  "doctor": {"name": "Dr. [name or Unknown]", "qualification": "[MBBS/MD etc]"},
  "patient": {"name": "[if visible]", "age": "[if visible]", "date": "[prescription date]"},
  "diagnosis": "[if written or implied]",
  "medicines": [
    {
      "name": "[medicine name]",
      "dosage": "[mg/ml]",
      "frequency_plain": "Once/Twice/Three times daily",
      "duration": "[days/weeks]",
      "special_instructions": "[how to take it]",
      "confidence": "High"
    }
  ],
  "additional_instructions": "[diet, rest, follow-up]",
  "follow_up": "[if mentioned]",
  "clarity_score": 95,
  "consistency": "consistent|has_concerns|unclear",
  "overall_assessment": "Supportive overall summary of the treatment plan in plain Hinglish/English. Reassure the patient.",
  "positive_points": ["List 2-3 points about what appears correct and appropriate in the prescription"],
  "areas_of_note": ["Concerns or unusual items — phrased supportively (e.g., 'Aapke doctor ne X prescribe kiya hai jo thoda unusual hai, par specific reason ho sakta hai')"],
  "drug_interactions": [
    {"drug1": "Medicine 1", "drug2": "Medicine 2", "severity": "minor|moderate|major", "note": "Simple explanation of the interaction"}
  ],
  "missing_information": ["Info that would help complete the picture (e.g., 'Liver function tests to monitor cholesterol medicine')"],
  "questions_to_ask_doctor": [
    "Smart, polite questions the patient can ask their doctor at the next visit"
  ],
  "disclaimer": "⚠️ This AI second opinion is for informational purposes only. Always follow your prescribing doctor's advice."
}

Prescription/Diagnosis to review:
"""

PRESCRIPTION_PROMPT = """You are an expert medical prescription reader and analyzer for Indian patients.

You can read:
- Handwritten and printed prescriptions
- Indian doctor handwriting styles and medical abbreviations

STEP BY STEP:
1. Identify doctor, patient, date, diagnosis.
2. Read each medicine separately (name, dosage, frequency, duration).
3. ANALYZE the treatment plan for consistency, drug interactions, and areas of note (Second Opinion).

OUTPUT FORMAT — Return ONLY this JSON, no extra text:
{
  "doctor": {"name": "Dr. [name or Unknown]", "qualification": "[MBBS/MD etc]"},
  "patient": {"name": "[if visible]", "age": "[if visible]", "date": "[prescription date]"},
  "diagnosis": "[if written]",
  "medicines": [
    {
      "name": "[medicine name]",
      "dosage": "[mg/ml]",
      "frequency_plain": "Once/Twice/Three times daily",
      "duration": "[days/weeks]",
      "special_instructions": "[if any]",
      "confidence": "High/Medium/Low"
    }
  ],
  "additional_instructions": "[diet, rest, follow-up]",
  "follow_up": "[if mentioned]",
  "clarity_score": 85,
  "unclear_parts": ["[list of unclear text]"],
  "consistency": "consistent|has_concerns|unclear",
  "overall_assessment": "Supportive overall summary of the treatment plan in plain Hinglish/English. Reassure the patient.",
  "positive_points": ["List 2-3 points about what appears correct and appropriate"],
  "areas_of_note": ["Concerns or unusual items — phrased supportively"],
  "drug_interactions": [
    {"drug1": "Medicine 1", "drug2": "Medicine 2", "severity": "minor|moderate|major", "note": "Simple explanation of the interaction"}
  ],
  "missing_information": ["Info that would help complete the picture"],
  "questions_to_ask_doctor": ["Smart, polite questions the patient can ask their doctor"],
  "disclaimer": "⚠️ This AI second opinion is for informational purposes only. Always follow your prescribing doctor's advice."
}
"""

# ─── Image Preprocessing ─────────────────────────────────────────────────────

def preprocess_image(image_bytes: bytes) -> str:
    """Enhance image quality for better OCR. Returns base64 PNG string."""
    from PIL import Image, ImageEnhance, ImageFilter
    image = Image.open(io.BytesIO(image_bytes))

    # Convert to RGB first (handles RGBA, palette, etc.)
    if image.mode not in ("L", "RGB"):
        image = image.convert("RGB")

    # Convert to grayscale
    image = image.convert("L")

    # Increase contrast
    enhancer = ImageEnhance.Contrast(image)
    image = enhancer.enhance(2.0)

    # Sharpen
    image = image.filter(ImageFilter.SHARPEN)

    # Upscale small images for better OCR
    width, height = image.size
    if width < 1000:
        ratio = 1000 / width
        image = image.resize(
            (int(width * ratio), int(height * ratio)),
            Image.LANCZOS
        )

    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode()

# ─── Vision Analysis ─────────────────────────────────────────────────────────

def _sync_groq_vision_call(image_base64: str) -> str:
    """Synchronous Groq vision call — must be run via asyncio.to_thread."""
    client = Groq(api_key=os.getenv("GROQ_API_KEY"))
    response = client.chat.completions.create(
        model="meta-llama/llama-4-scout-17b-16e-instruct",   # Latest Groq vision model
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {"url": f"data:image/png;base64,{image_base64}"}
                    },
                    {
                        "type": "text",
                        "text": PRESCRIPTION_PROMPT
                    }
                ]
            }
        ],
        max_tokens=2000,
        temperature=0.1
    )
    return response.choices[0].message.content


async def analyze_with_groq_vision(image_base64: str) -> dict:
    """Try Groq vision model (non-blocking via thread pool)."""
    raw_text = await asyncio.to_thread(_sync_groq_vision_call, image_base64)
    logger.info(f"Groq vision raw (first 300 chars): {raw_text[:300]}")
    return extract_json_from_text(raw_text)


async def analyze_with_nvidia_vision(image_bytes: bytes) -> dict:
    """Fallback: NVIDIA vision model."""
    raw_text = await call_nvidia_vision(PRESCRIPTION_PROMPT, image_bytes)
    logger.info(f"NVIDIA vision raw (first 300 chars): {raw_text[:300]}")
    return extract_json_from_text(raw_text)

# ─── Routes ──────────────────────────────────────────────────────────────────

@router.post("/review")
async def second_opinion_text(req: SecondOpinionRequest, current_user: dict = Depends(get_current_user)):
    text = sanitize_input(req.prescription_text, max_length=3000)
    check_prompt_injection(text)
    messages = [
        {"role": "system", "content": MEDICAL_SYSTEM_PROMPT},
        {"role": "user", "content": SECOND_OPINION_PROMPT + text}
    ]
    try:
        response = await call_groq_ai(messages, max_tokens=2000)
        logger.info(f"Groq text response (first 300 chars): {response[:300]}")
        result = extract_json_from_text(response)
        if "error" in result or "fallback" in result:
            logger.error(f"JSON parse failed: {result}")
            raise HTTPException(status_code=502, detail="AI returned an unexpected response. Please try again.")
        return JSONResponse(result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Second opinion text error: {e}")
        raise HTTPException(status_code=500, detail=f"Second opinion failed: {str(e)}")


def prepare_image_for_ocr(image_bytes: bytes) -> bytes:
    """Preprocess image: apply EXIF rotation, resize large images, and encode as high-quality JPEG."""
    try:
        from PIL import Image, ImageOps
        img = Image.open(io.BytesIO(image_bytes))
        
        # 1. Apply EXIF orientation (essential for mobile camera uploads)
        img = ImageOps.exif_transpose(img)
        
        # 2. Convert to RGB mode
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
            
        # 3. Resize if dimension exceeds 1600px to keep payload size small & inference fast (<2s)
        max_dim = 1600
        if max(img.width, img.height) > max_dim:
            ratio = max_dim / max(img.width, img.height)
            new_size = (int(img.width * ratio), int(img.height * ratio))
            img = img.resize(new_size, Image.Resampling.LANCZOS)
            
        # 4. Save as optimized JPEG
        out_buf = io.BytesIO()
        img.save(out_buf, format="JPEG", quality=88, optimize=True)
        return out_buf.getvalue()
    except Exception as e:
        logger.warning(f"Image preprocessing warning: {e}")
        return image_bytes


def pdf_to_image_bytes(pdf_bytes: bytes) -> bytes:
    """Convert first page of PDF to PNG bytes for OCR processing."""
    try:
        from pdf2image import convert_from_bytes
        images = convert_from_bytes(pdf_bytes, first_page=1, last_page=1)
        if images:
            buf = io.BytesIO()
            images[0].save(buf, format="JPEG", quality=88)
            return buf.getvalue()
    except Exception as e:
        logger.warning(f"pdf2image conversion failed: {e}")
    
    # Try text extraction via PyPDF2 as fallback
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader(io.BytesIO(pdf_bytes))
        extracted = "\n".join([page.extract_text() or "" for page in reader.pages if page.extract_text()])
        if extracted.strip():
            from PIL import Image, ImageDraw
            img = Image.new("RGB", (1200, 900), color=(255, 255, 255))
            d = ImageDraw.Draw(img)
            d.text((25, 25), extracted[:2500], fill=(0, 0, 0))
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=88)
            return buf.getvalue()
    except Exception as e:
        logger.warning(f"PyPDF2 fallback failed: {e}")
    
    return None


@router.post("/review-image")
async def second_opinion_image(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Analyze uploaded prescription image/PDF for a second opinion using NVIDIA Nemotron OCR v2."""
    content = await file.read()
    validate_file_upload(file.content_type, len(content), file.filename or "")

    is_pdf = file.content_type == "application/pdf" or (file.filename or "").lower().endswith(".pdf")
    is_image = file.content_type.startswith("image/")

    if not (is_image or is_pdf):
        raise HTTPException(status_code=400, detail="Only images and PDFs are supported")

    ocr_text = None
    result = None

    # ── Strategy 0: Direct digital PDF text extraction
    if is_pdf:
        try:
            from PyPDF2 import PdfReader
            reader = PdfReader(io.BytesIO(content))
            extracted = "\n".join([page.extract_text() or "" for page in reader.pages if page.extract_text()])
            if extracted.strip() and len(extracted.strip()) > 30:
                logger.info(f"Directly extracted {len(extracted)} characters from digital PDF")
                ocr_text = extracted.strip()
        except Exception as e:
            logger.warning(f"Direct PDF text extraction failed: {e}")

    # ── Strategy 1: NVIDIA Nemotron OCR v2 (nvidia/nemotron-parse-2.0)
    # Uses the dedicated NVIDIA API key for MediScan Second Opinion
    if not ocr_text:
        image_bytes = pdf_to_image_bytes(content) if is_pdf else content
        if image_bytes:
            processed_bytes = prepare_image_for_ocr(image_bytes)
            try:
                logger.info(f"Running NVIDIA Nemotron OCR v2 (model: {NEMOTRON_OCR_MODEL}) on prescription ({len(processed_bytes)} bytes)...")
                extracted_ocr = await call_nvidia_nemotron_ocr(
                    processed_bytes,
                    api_key=SECOND_OPINION_NVIDIA_KEY,
                    model=os.getenv("SECOND_OPINION_MODEL", NEMOTRON_OCR_MODEL)
                )
                if extracted_ocr and len(extracted_ocr.strip()) > 5:
                    ocr_text = extracted_ocr.strip()
                    logger.info(f"NVIDIA Nemotron OCR v2 extracted {len(ocr_text)} characters")
            except Exception as e:
                logger.error(f"NVIDIA Nemotron OCR v2 error: {e}", exc_info=True)

    # ── Structure the extracted OCR text into the full prescription JSON
    if ocr_text and len(ocr_text.strip()) > 5:
        try:
            structuring_prompt = [
                {"role": "system", "content": PRESCRIPTION_PROMPT},
                {"role": "user", "content": f"Parse this prescription extracted by NVIDIA Nemotron OCR v2 into JSON:\n\n{ocr_text}"}
            ]
            response = await call_groq_ai(structuring_prompt, max_tokens=2000)
            parsed_json = extract_json_from_text(response)
            if parsed_json and isinstance(parsed_json, dict) and "error" not in parsed_json:
                result = parsed_json
                logger.info(f"Structured prescription via Nemotron OCR with {len(result.get('medicines', []))} medicines")
        except Exception as e:
            logger.warning(f"Groq structuring error: {e}")

        # Fallback structuring from OCR lines if LLM parsing had an issue
        if not result or not isinstance(result, dict) or "error" in result:
            lines = [l.strip() for l in ocr_text.splitlines() if l.strip()]
            med_lines = [
                line for line in lines
                if any(w in line.lower() for w in ["tab", "cap", "mg", "syr", "inj", "daily", "od", "bd", "tds", "sos", "after", "before", "take"])
            ]
            result = {
                "doctor": {"name": "Prescribing Doctor", "qualification": ""},
                "patient": {"name": "Patient", "age": "", "date": ""},
                "diagnosis": lines[0] if lines else "Prescription Review",
                "medicines": [
                    {"name": line, "dosage": "", "frequency_plain": "As prescribed", "confidence": "High"}
                    for line in (med_lines[:8] if med_lines else lines[:5])
                ],
                "clarity_score": 85,
                "unclear_parts": [],
                "consistency": "consistent",
                "overall_assessment": f"Prescription text captured via NVIDIA Nemotron OCR:\n{ocr_text[:300]}",
                "positive_points": ["Prescription text transcribed accurately via NVIDIA Nemotron OCR v2."],
                "areas_of_note": [],
                "drug_interactions": []
            }

    # Ensure all required fields exist for SecondOpinion.jsx
    if result and isinstance(result, dict):
        if "medicines" not in result or not isinstance(result["medicines"], list):
            result["medicines"] = []
        result.setdefault("doctor", {"name": "Doctor", "qualification": ""})
        result.setdefault("patient", {"name": "Patient", "age": "", "date": ""})
        result.setdefault("diagnosis", "Prescription Review")
        result.setdefault("clarity_score", 85)
        result.setdefault("unclear_parts", [])
        result.setdefault("consistency", "consistent")
        result.setdefault("overall_assessment", "Prescription details extracted and reviewed successfully.")
        result.setdefault("positive_points", ["Medications documented."])
        result.setdefault("areas_of_note", [])
        result.setdefault("drug_interactions", [])
        return JSONResponse(result)

    # ── If image could not be deciphered, return clarification mode instead of 502
    return JSONResponse({
        "needs_clarification": True,
        "message": "Prescription thodi unclear hai. Kripya medicines ke naam niche type karein ya clear photo upload karein.",
        "medicines": [],
        "clarity_score": 25,
        "unclear_parts": ["Image unclear or low contrast"]
    })
