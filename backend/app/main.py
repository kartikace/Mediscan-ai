from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response, PlainTextResponse
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

# ── Rate Limiting ────────────────────────────────────────────────
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.core.ratelimit import limiter

load_dotenv()

# ── Security Startup Checks ──────────────────────────────────────
import sys as _sys
_secret_key = os.getenv("SECRET_KEY", "")
_weak_defaults = {"mediscan-super-secret-key-change-in-production-2024", "secret", "changeme", ""}
if _secret_key in _weak_defaults:
    _env = os.getenv("ENVIRONMENT", "development")
    if _env == "production":
        print(
            "FATAL: SECRET_KEY is weak or default. Set a strong random key in production!\n"
            "Generate one with: python -c \"import secrets; print(secrets.token_hex(32))\"",
            file=_sys.stderr
        )
    else:
        print("[WARN] SECRET_KEY is weak. Update it before deploying to production.", file=_sys.stderr)

from app.routers import (
    analyze, symptoms, medicines, interactions,
    emergency, trends, mental, report_gen, second_opinion,
    nutrition, vaccines, family, fingerprint, support, auth, reminders, briefing,
    payments
)
# DPDP Act 2023 compliance routers
from app.routers import consent, data_rights, grievance, privacy as privacy_notice
from app.middleware.audit import AuditMiddleware

# ── Swagger/ReDoc DISABLED — API docs hidden from public ─────────
# docs_url=None    → /docs  returns 404
# redoc_url=None   → /redoc returns 404
# openapi_url=None → /openapi.json returns 404 (no schema leak)
app = FastAPI(
    title="MediScan AI API",
    description="AI-powered healthcare platform backend",
    version="2.0.0",
    strict_slashes=False,
    redirect_slashes=False,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

# Attach rate limiter to app
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ── CORS CONFIGURATION ───────────────────────────────────────────
cors_env = os.getenv("CORS_ORIGINS")

if not cors_env:
    environment = os.getenv("ENVIRONMENT", "development")
    if environment == "production":
        # In production, CORS_ORIGINS MUST be set
        import sys
        print(
            "FATAL: CORS_ORIGINS env var not set in production! "
            "Set it to your frontend domain (e.g. https://mediscanai.co.in)",
            file=sys.stderr
        )
    # Fallback for local dev
    cors_env = "http://localhost:5173,http://localhost:3000"

origins = [o.strip() for o in cors_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DPDP Act 2023 — Audit trail middleware
# Logs every sensitive health/consent action to audit_logs table
app.add_middleware(AuditMiddleware)

@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    # Suppress tech-stack disclosure
    response.headers["Server"] = "MediScan"
    if "x-powered-by" in response.headers:
        del response.headers["x-powered-by"]
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'self';"
    )
    # Strip stack-identifying headers that leak infrastructure details
    for header_to_strip in ["x-render-origin-server", "rndr-id", "x-powered-by"]:
        if header_to_strip in response.headers:
            del response.headers[header_to_strip]
    # Prevent medical data from being cached by CDN/proxies
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
        response.headers["Pragma"] = "no-cache"
    return response

from collections import defaultdict
import time
from fastapi.responses import JSONResponse

global_request_counts = defaultdict(list)

@app.middleware("http")
async def global_rate_limit(request: Request, call_next):
    ip = request.client.host if request.client else "127.0.0.1"
    now = time.time()
    # clean up old requests
    global_request_counts[ip] = [t for t in global_request_counts[ip] if now - t < 60]
    if len(global_request_counts[ip]) >= 100:
        return JSONResponse(status_code=429, content={"detail": "Too Many Requests"})
    global_request_counts[ip].append(now)
    response = await call_next(request)
    return response

@app.get("/api/health")
async def health():
    return {"status": "ok", "environment": os.getenv("ENVIRONMENT", "development")}

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    import traceback
    is_debug = os.getenv("DEBUG", "false").lower() == "true"
    
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal Server Error" if not is_debug else str(exc),
            "traceback": traceback.format_exc() if is_debug else None
        }
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """SECURITY: Sanitize 422 responses to prevent leaking Pydantic internals."""
    is_debug = os.getenv("DEBUG", "false").lower() == "true"
    if is_debug:
        return JSONResponse(
            status_code=422,
            content={"detail": exc.errors()}
        )
    return JSONResponse(
        status_code=422,
        content={"detail": "Invalid input"}
    )


# ── Routers ──────────────────────────────────────────────────────
# Core routers
app.include_router(analyze.router,        prefix="/api/analyze",         tags=["Report Analysis"])
app.include_router(symptoms.router,       prefix="/api/symptoms",        tags=["Symptom Checker"])
app.include_router(medicines.router,      prefix="/api/medicines",       tags=["Medicines"])
app.include_router(interactions.router,   prefix="/api/interactions",    tags=["Drug Interactions"])
app.include_router(emergency.router,      prefix="/api/emergency",       tags=["Emergency"])
app.include_router(trends.router,         prefix="/api/trends",          tags=["Health Trends"])
app.include_router(mental.router,         prefix="/api/mental",          tags=["Mental Health"])
app.include_router(report_gen.router,     prefix="/api/report",          tags=["Report Generation"])
app.include_router(second_opinion.router, prefix="/api/second-opinion",  tags=["Second Opinion"])

# New feature routers
app.include_router(nutrition.router,      prefix="/api/nutrition",       tags=["Nutrition"])
app.include_router(vaccines.router,       prefix="/api/vaccines",        tags=["Vaccination"])
app.include_router(family.router,         prefix="/api/family",          tags=["Family Vault"])
app.include_router(fingerprint.router,    prefix="/api/fingerprint",     tags=["Health Fingerprint"])
app.include_router(support.router,        prefix="/api/support",         tags=["Account Support"])
app.include_router(auth.router,           prefix="/api/auth",            tags=["Authentication"])
app.include_router(reminders.router,      prefix="/api/reminders",       tags=["Reminders"])
app.include_router(briefing.router,       prefix="/api/briefing",        tags=["Daily Briefing"])
app.include_router(payments.router,       prefix="/api/payments",        tags=["Payments"])

# DPDP Act 2023 compliance routers
app.include_router(consent.router,        prefix="/api/consent",         tags=["DPDP Consent"])
app.include_router(data_rights.router,    prefix="/api/data",            tags=["DPDP Data Rights"])
app.include_router(grievance.router,      prefix="/api/grievance",       tags=["DPDP Grievance"])
app.include_router(privacy_notice.router, prefix="/api/privacy",         tags=["DPDP Privacy Notice"])


@app.get("/")
async def root():
    return {"status": "ok"}

@app.get("/health")
async def health_check(request: Request):
    return {"status": "healthy", "environment": os.getenv("ENVIRONMENT", "development")}

@app.get("/robots.txt", response_class=PlainTextResponse)
async def get_robots():
    return "User-agent: *\nDisallow: /api/\nDisallow: /docs\nDisallow: /redoc\n"