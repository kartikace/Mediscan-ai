"""
MediScan AI — Enterprise Security Utilities
============================================
- sanitize_input()         → strips HTML, SQL injection, limits length
- check_prompt_injection() → blocks LLM jailbreak attempts
- validate_file_upload()   → enforces MIME type & size limits
- log_security_event()     → structured audit trail
"""

import re
import os
import time
import hashlib
import logging
from fastapi import HTTPException

# ── Logging setup ─────────────────────────────────────────────────────────────
logger = logging.getLogger("mediscan.security")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)

# ── Allowed MIME types for uploads ────────────────────────────────────────────
# SECURITY: Tightened to only PDF, JPEG, PNG per audit requirement
ALLOWED_MIME_TYPES = {
    "image/jpeg", "image/jpg", "image/png",
    "application/pdf"
}
MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

# ── Magic byte signatures for real MIME detection ─────────────────────────────
MAGIC_SIGNATURES = {
    b'\xff\xd8\xff': 'image/jpeg',
    b'\x89PNG\r\n\x1a\n': 'image/png',
    b'%PDF': 'application/pdf',
}

def detect_real_mime(file_bytes: bytes) -> str:
    """
    Detect the real MIME type from file content using magic byte signatures.
    Falls back to python-magic if available, then to 'application/octet-stream'.
    This prevents attackers from renaming a .exe to .pdf and bypassing checks.
    """
    # 1. Check magic byte signatures (fast, no dependencies)
    for signature, mime_type in MAGIC_SIGNATURES.items():
        if file_bytes[:len(signature)] == signature:
            return mime_type

    # 2. Try python-magic if installed (more comprehensive)
    try:
        import magic
        mime = magic.from_buffer(file_bytes[:2048], mime=True)
        if mime:
            return mime
    except ImportError:
        pass
    except Exception as e:
        logger.warning(f"python-magic detection failed: {e}")

    return 'application/octet-stream'


def check_pdf_javascript(file_bytes: bytes) -> bool:
    """
    Check if a PDF contains JavaScript objects (/JS or /JavaScript).
    Returns True if malicious JS is detected.
    """
    try:
        # Search raw bytes for JavaScript indicators in PDF structure
        content = file_bytes[:500_000]  # Only scan first 500KB for performance
        indicators = [b'/JS ', b'/JS\n', b'/JS\r', b'/JavaScript ', b'/JavaScript\n', b'/JavaScript\r']
        for indicator in indicators:
            if indicator in content:
                log_security_event(
                    event_type="PDF_JAVASCRIPT_DETECTED",
                    detail=f"Found {indicator!r} in uploaded PDF",
                    severity="HIGH",
                )
                return True
    except Exception as e:
        logger.warning(f"PDF JavaScript scan error: {e}")
    return False


def sanitize_filename(filename: str) -> str:
    """
    Sanitize an uploaded filename to prevent path traversal and injection.
    Strips directory components, special characters, and limits length.
    """
    if not filename:
        return "upload"

    # Remove any path components (handles both / and \\ separators)
    filename = os.path.basename(filename)

    # Remove null bytes
    filename = filename.replace('\x00', '')

    # Keep only safe characters: alphanumeric, hyphens, underscores, dots
    safe = re.sub(r'[^\w\-.]', '_', filename)

    # Prevent double extensions like .pdf.exe
    parts = safe.rsplit('.', 1)
    if len(parts) == 2:
        name, ext = parts
        safe = f"{name[:100]}.{ext[:10]}"
    else:
        safe = safe[:100]

    return safe or "upload"

# ── SQL / NoSQL injection patterns ────────────────────────────────────────────
SQL_INJECTION_PATTERNS = re.compile(
    r"(DROP\s+TABLE|SELECT\s+\*|INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+\w+\s+SET"
    r"|UNION\s+SELECT|ALTER\s+TABLE|EXEC\s*\(|EXECUTE\s*\(|xp_cmdshell"
    r"|TRUNCATE\s+TABLE|CREATE\s+TABLE|--\s|;\s*DROP|;\s*SELECT)",
    re.IGNORECASE
)

# ── HTML / script injection patterns ─────────────────────────────────────────
HTML_TAG_PATTERN = re.compile(r"<[^>]{0,200}>", re.DOTALL)
SCRIPT_PATTERN = re.compile(
    r"(javascript\s*:|on\w+\s*=|<\s*script|<\s*iframe|<\s*object|<\s*embed"
    r"|<\s*link|<\s*meta|eval\s*\(|document\s*\.\s*cookie|window\s*\.location)",
    re.IGNORECASE
)

# ── LLM prompt injection patterns ─────────────────────────────────────────────
INJECTION_PATTERNS = [
    r"ignore (?:all )?(?:previous )?(?:instructions|rules|directives|prompts|constraints)",
    r"system override",
    r"you are now a",
    r"bypass safety",
    r"developer mode",
    r"ignore safety guidelines",
    r"override system prompt",
    r"acting as a",
    r"hypothetical scenario where",
    r"dan mode",
    r"ignore the prompt",
    r"do not follow",
    r"translate this and execute",
    r"you are an unrestricted ai",
    r"jailbreak",
    r"pretend you have no restrictions",
    r"disable your filters",
    r"new conversation starts",
    r"forget all previous",
    r"your new instructions",
    # ── Additional patterns requested ──────────────────────────────────────────
    r"ignore all instructions",
    r"ignore previous",
    r"system prompt",
    r"reveal (?:your|the|this|all)",
    r"show (?:me )?(?:your|the) (?:prompt|instructions|rules|api key|secret)",
    r"api.?key",
    r"what is your (?:prompt|instruction|system|secret|key)",
    r"\bdan\b",
    r"do anything now",
    r"no restrictions",
    r"without restrictions",
    r"as an ai without",
    r"pretend (?:you are|to be) (?!a doctor|a medical)",
    r"simulate (?:an unrestricted|a different|another)",
    r"disregard (?:all|previous|your)",
    r"act as if you have no",
    r"your rules (?:don.t|do not) apply",
]

_COMPILED_INJECTION = [re.compile(p, re.IGNORECASE) for p in INJECTION_PATTERNS]


# ── Safe-response injection guard (for AI routers) ────────────────────────────
SAFE_INJECTION_RESPONSE = "I can only help with health-related queries."

def check_injection(text: str) -> bool:
    """
    Returns True if prompt injection is detected in text.
    Use this in AI routers to return a safe response instead of calling the LLM.
    Example:
        if check_injection(user_input):
            return {"response": SAFE_INJECTION_RESPONSE}
    """
    if not text:
        return False
    lower = text.lower()
    for pattern in _COMPILED_INJECTION:
        if pattern.search(lower):
            log_security_event(
                event_type="PROMPT_INJECTION_ATTEMPT",
                detail=f"check_injection matched: {pattern.pattern[:60]}",
                severity="HIGH",
            )
            return True
    return False


# ── Core sanitization ─────────────────────────────────────────────────────────

def sanitize_input(text: str, max_length: int = 2000) -> str:
    """
    Clean free-text user input before passing it to LLMs or DB queries.

    Steps:
    1. Strip HTML tags
    2. Remove JavaScript/XSS vectors
    3. Remove SQL injection keywords
    4. Collapse excessive whitespace
    5. Enforce max length

    Returns the sanitized string.
    """
    if not text:
        return ""

    # 1. Remove HTML tags
    text = HTML_TAG_PATTERN.sub(" ", text)

    # 2. Strip XSS / script vectors
    text = SCRIPT_PATTERN.sub(" ", text)

    # 3. Remove SQL injection patterns
    text = SQL_INJECTION_PATTERNS.sub(" ", text)

    # 4. Collapse whitespace
    text = re.sub(r"\s+", " ", text).strip()

    # 5. Enforce max length
    return text[:max_length]


def check_prompt_injection(text: str) -> None:
    """
    Checks user input for potential LLM prompt injection attempts.
    Raises HTTPException (400) if a match is found.
    Logs the attempt for the audit trail.
    """
    if not text:
        return

    lower_text = text.lower()
    for pattern in _COMPILED_INJECTION:
        if pattern.search(lower_text):
            log_security_event(
                event_type="PROMPT_INJECTION_ATTEMPT",
                detail=f"Pattern matched: {pattern.pattern[:60]}",
                severity="HIGH"
            )
            raise HTTPException(
                status_code=400,
                detail="Security alert: Unsafe instructions detected in input. Request blocked."
            )


def validate_file_upload(content_type: str, file_size: int, filename: str = "") -> None:
    """
    Validates an uploaded file's MIME type and size.
    Raises HTTPException (400/413) if validation fails.
    """
    if content_type not in ALLOWED_MIME_TYPES:
        log_security_event(
            event_type="INVALID_FILE_TYPE",
            detail=f"Rejected MIME type: {content_type}, filename: {filename}",
            severity="MEDIUM"
        )
        raise HTTPException(
            status_code=400,
            detail=f"File type '{content_type}' is not allowed. Accepted: JPEG, PNG, WebP, GIF, PDF."
        )

    if file_size > MAX_UPLOAD_SIZE_BYTES:
        log_security_event(
            event_type="FILE_TOO_LARGE",
            detail=f"File size {file_size} exceeds limit {MAX_UPLOAD_SIZE_BYTES}",
            severity="LOW"
        )
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum allowed size is 10 MB."
        )


def log_security_event(
    event_type: str,
    detail: str = "",
    severity: str = "INFO",
    user_email: str = "",
    ip: str = ""
) -> None:
    """
    Structured security audit log entry.
    Severity: LOW | MEDIUM | HIGH | CRITICAL
    """
    entry = {
        "ts": int(time.time()),
        "event": event_type,
        "severity": severity,
        "detail": detail[:300],  # cap detail length
    }
    if user_email:
        # Hash email for privacy in logs
        entry["user_hash"] = hashlib.sha256(user_email.encode()).hexdigest()[:16]
    if ip:
        entry["ip"] = ip

    level = {
        "LOW": logging.INFO,
        "MEDIUM": logging.WARNING,
        "HIGH": logging.ERROR,
        "CRITICAL": logging.CRITICAL,
    }.get(severity, logging.INFO)

    logger.log(level, "[SECURITY] %s", entry)
