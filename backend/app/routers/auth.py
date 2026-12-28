from fastapi import APIRouter, HTTPException, Depends, Request, BackgroundTasks
from pydantic import BaseModel
import httpx
import os
import random
import time
from dotenv import load_dotenv
from app.lib.supabase import supabase, supabase_admin
from app.services.auth_service import create_access_token, get_current_user
from app.core.ratelimit import limiter

load_dotenv()

router = APIRouter()

BREVO_API_KEY = os.getenv("BREVO_API_KEY")
CAPTCHA_SECRET_KEY = os.getenv("RECAPTCHA_SECRET_KEY", "")
SENDER_EMAIL = "ankitajewellers71@gmail.com"
SENDER_NAME = "MediScan AI"


verified_tokens_cache = {}

# ── Per-email rate limiting for forgot-password (3 per day) ──────────────
forgot_password_email_tracker = {}
FORGOT_PW_MAX_PER_DAY = 3

# ── Per-email rate limiting for login (20 per hour) ─────────────────────
login_email_tracker = {}
LOGIN_MAX_PER_HOUR = 20

# ── Direct Supabase REST helpers (bypasses SDK, reads env at runtime) ─────

def _supa_hdrs():
    """Read credentials fresh at each request — never stale from module load."""
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    return {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }

def _supa_base():
    """Read URL fresh at each request."""
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    if not url:
        raise Exception("SUPABASE_URL env var not set!")
    return url

async def _supa_get_otp(email: str) -> dict | None:
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.get(f"{_supa_base()}/rest/v1/otps?email=eq.{email}&select=*",
                        headers=_supa_hdrs())
        data = r.json()
        return data[0] if isinstance(data, list) and data else None

async def _supa_upsert_otp(email: str, code: str):
    now = int(time.time())
    hdrs = {**_supa_hdrs(), "Prefer": "resolution=merge-duplicates,return=representation"}
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.post(f"{_supa_base()}/rest/v1/otps", headers=hdrs,
                         json={"email": email, "code": code, "attempts": 0,
                               "created": now, "expires": now + 600})
        if r.status_code not in (200, 201):
            raise Exception(f"upsert [{r.status_code}]: {r.text[:200]}")

async def _supa_update_otp(email: str, attempts: int):
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.patch(f"{_supa_base()}/rest/v1/otps?email=eq.{email}",
                          headers=_supa_hdrs(), json={"attempts": attempts})
        if r.status_code not in (200, 204):
            raise Exception(f"update [{r.status_code}]")

async def _supa_delete_otp(email: str):
    async with httpx.AsyncClient(timeout=10) as c:
        await c.delete(f"{_supa_base()}/rest/v1/otps?email=eq.{email}",
                       headers=_supa_hdrs())

async def _supa_upsert_mfa_otp(email: str, code: str):
    now = int(time.time())
    hdrs = {**_supa_hdrs(), "Prefer": "resolution=merge-duplicates,return=representation"}
    async with httpx.AsyncClient(timeout=10) as c:
        r = await c.post(f"{_supa_base()}/rest/v1/otps", headers=hdrs,
                         json={"email": email, "code": code, "attempts": 0,
                               "created": now, "expires": now + 600})
        if r.status_code not in (200, 201):
            raise Exception(f"MFA store [{r.status_code}]: {r.text[:200]}")




async def _bg_send_email(email: str, subject: str, html_content: str):
    """Background task to send email via Brevo without blocking the response."""
    if not BREVO_API_KEY:
        return
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={"api-key": BREVO_API_KEY, "Content-Type": "application/json"},
                json={
                    "sender": {"name": SENDER_NAME, "email": SENDER_EMAIL},
                    "to": [{"email": email}],
                    "subject": subject,
                    "htmlContent": html_content
                }
            )
            if resp.status_code >= 400:
                print(f"[BG Email] Delivery failed: {resp.text}")
    except Exception as e:
        print(f"[BG Email] Error: {e}")


async def verify_captcha(token: str) -> bool:
    """Verify Google reCAPTCHA token server-side. Returns True if valid.
    H-3 FIX: Removed 5-minute replay cache — each token is verified fresh (single-use).
    """
    if not CAPTCHA_SECRET_KEY:
        print("[CAPTCHA] WARNING: RECAPTCHA_SECRET_KEY not set — skipping CAPTCHA check")
        return True
    if not token:
        return False

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://www.google.com/recaptcha/api/siteverify",
                data={"secret": CAPTCHA_SECRET_KEY, "response": token},
                timeout=5.0
            )
            result = resp.json()
            return result.get("success", False)
    except Exception as e:
        print(f"[CAPTCHA] Verification error: {e}")
        return False

class SendOTPRequest(BaseModel):
    email: str
    captcha_token: str = ""  # Optional in dev, required in prod

class VerifyOTPRequest(BaseModel):
    email: str
    code: str

class LoginRequest(BaseModel):
    email: str
    password: str
    captcha_token: str = ""  # Optional in dev, required in prod

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    captcha_token: str = ""  # Optional in dev, required in prod

    def validate_password(self):
        """Fix #4: Server-side password strength enforcement"""
        import re
        p = self.password
        if len(p) < 8:
            raise ValueError('Password must be at least 8 characters')
        if not re.search(r'[A-Z]', p):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', p):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', p):
            raise ValueError('Password must contain at least one number')
        if not re.search(r'[^A-Za-z0-9]', p):
            raise ValueError('Password must contain at least one special character (!@#$%^&* etc.)')
        return True

class ForgotPasswordRequest(BaseModel):
    email: str
    captcha_token: str = ""  # Required in prod

@router.post("/forgot-password")
@limiter.limit("3/hour")
async def forgot_password(request: Request, req_body: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    """Generate a password reset link and send it via Brevo.
    Always returns a generic success message to prevent email enumeration.
    """
    # CAPTCHA: verify if token provided, but don't hard-block if missing.
    # forgot-password page has no CAPTCHA widget — rate limiting is the primary guard.
    if req_body.captcha_token:
        if not await verify_captcha(req_body.captcha_token):
            raise HTTPException(status_code=403, detail="CAPTCHA verification failed. Please try again.")

    email = req_body.email.strip().lower()
    if not email or '@' not in email:
        raise HTTPException(status_code=400, detail="Valid email is required.")

    GENERIC_RESPONSE = {"message": "If that email is registered, a password reset link has been sent."}

    # Per-email rate limiting: max 3 reset requests per day
    now = time.time()
    if email in forgot_password_email_tracker:
        forgot_password_email_tracker[email] = [
            t for t in forgot_password_email_tracker[email] if now - t < 86400
        ]
        if len(forgot_password_email_tracker[email]) >= FORGOT_PW_MAX_PER_DAY:
            return GENERIC_RESPONSE
    else:
        forgot_password_email_tracker[email] = []
    forgot_password_email_tracker[email].append(now)

    if len(forgot_password_email_tracker) > 5000:
        forgot_password_email_tracker.clear()

    # Check email service is configured
    if not BREVO_API_KEY:
        print("[ForgotPassword] BREVO_API_KEY not set — cannot send reset email")
        return GENERIC_RESPONSE

    base_url = os.getenv("FRONTEND_URL", "https://mediscanai.co.in")
    redirect_url = f"{base_url}/reset-password"

    try:
        # Generate the recovery link via Supabase Admin API
        res = supabase_admin.auth.admin.generate_link(
            params={
                "type": "recovery",
                "email": email,
                "options": {"redirect_to": redirect_url}
            }
        )

        # Safely extract action_link
        action_link = None
        if hasattr(res, 'properties') and res.properties:
            action_link = getattr(res.properties, 'action_link', None)
        if not action_link:
            print(f"[ForgotPassword] No action_link in Supabase response for {email}")
            return GENERIC_RESPONSE

        html_content = f"""
        <div style="font-family: sans-serif; padding: 24px; background: #f0f4f8; max-width: 500px; margin: 0 auto; border-radius: 12px;">
          <div style="text-align:center; margin-bottom:20px;">
            <span style="font-size:2rem;">🏥</span>
            <h2 style="color:#0066CC; margin:8px 0;">MediScan AI</h2>
          </div>
          <p style="color:#333;">You requested a password reset for your MediScan AI account.</p>
          <div style="text-align:center; margin:24px 0;">
            <a href="{action_link}" style="display:inline-block; background:#0066CC; color:#fff; padding:14px 28px; text-decoration:none; border-radius:8px; font-weight:bold;">Reset Password</a>
          </div>
          <p style="color:#666; font-size:0.9rem;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
        </div>
        """
        background_tasks.add_task(_bg_send_email, email, "MediScan AI — Reset your password", html_content)
        print(f"[ForgotPassword] Reset email queued for: {email}")

    except Exception as e:
        # Log internally but never expose error to client (prevents email enumeration + info leak)
        print(f"[ForgotPassword] Error (not exposed to client): {type(e).__name__}: {e}")

    return GENERIC_RESPONSE

@router.post("/send-otp")
@limiter.limit("5/minute")
async def send_otp(request: Request, req_body: SendOTPRequest, background_tasks: BackgroundTasks):
    # CAPTCHA: verify only if token is provided.
    # Registration page may not always have a CAPTCHA widget loaded;
    # rate limiting (5/min per IP) is the primary guard in that case.
    if req_body.captcha_token:
        if not await verify_captcha(req_body.captcha_token):
            raise HTTPException(status_code=403, detail="CAPTCHA verification failed. Please try again.")

    if not BREVO_API_KEY:
        print("FATAL: BREVO_API_KEY is not set in environment variables!")
        raise HTTPException(status_code=500, detail="Email service not configured. Contact support.")

    email = req_body.email.strip().lower()
    print(f"[OTP] Request received for: {email}")

    # Rate limit check via Supabase (1 OTP per 30s)
    try:
        existing = await _supa_get_otp(email)
        if existing:
            created_at = existing.get("created", 0)
            if time.time() - created_at < 30:
                remaining = int(30 - (time.time() - created_at))
                raise HTTPException(status_code=429, detail=f"Please wait {remaining}s before requesting another OTP.")
    except HTTPException:
        raise
    except Exception as e:
        print(f"[OTP] Rate-limit check error (non-fatal): {e}")

    code = str(random.randint(100000, 999999))

    # Store in Supabase via direct REST (bypasses SDK)
    try:
        await _supa_upsert_otp(email, code)
    except Exception as e:
        print(f"[OTP] CRITICAL: Store error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to store OTP: {e}")


    # Send via Brevo in Background
    html_content = f"""
    <div style="font-family: sans-serif; padding: 20px; background: #f4f7f6;">
        <h2>MediScan AI Verification</h2>
        <p>Your code is:</p>
        <h1 style="letter-spacing: 5px; color: #0066CC;">{code}</h1>
        <p>Valid for 10 minutes.</p>
    </div>
    """
    background_tasks.add_task(_bg_send_email, email, "Your MediScan AI Verification Code", html_content)

    return {"message": "OTP sent successfully"}

@router.post("/verify-otp")
@limiter.limit("10/minute")
async def verify_otp(request: Request, req_body: VerifyOTPRequest):
    email = req_body.email.strip().lower()
    code = req_body.code.strip()

    try:
        stored = await _supa_get_otp(email)
        if not stored:
            raise HTTPException(status_code=400, detail="No OTP found for this email.")

        attempts = stored.get("attempts", 0)

        # 1. Check if blocked
        if attempts >= 5:
            await _supa_delete_otp(email)
            raise HTTPException(status_code=403, detail="Too many failed attempts. Please request a new OTP.")

        # 2. Check expiry
        if time.time() > stored["expires"]:
            await _supa_delete_otp(email)
            raise HTTPException(status_code=400, detail="OTP expired")

        # 3. Verify code
        if stored["code"] != code:
            await _supa_update_otp(email, attempts + 1)
            remaining = 5 - (attempts + 1)
            raise HTTPException(status_code=400, detail=f"Invalid OTP. {remaining} attempts left.")

        # Success — remove used OTP
        await _supa_delete_otp(email)

    except HTTPException:
        raise
    except Exception as e:
        print(f"[VerifyOTP] Error: {e}")
        raise HTTPException(status_code=500, detail="Database error during verification")

    # Generate JWT
    access_token = create_access_token({"sub": email})
    
    return {
        "status": "verified", 
        "email": email, 
        "access_token": access_token,
        "token_type": "bearer"
    }

class VerifyMFARequest(BaseModel):
    mfa_token: str
    otp_code: str

async def _send_otp_email(email: str, code: str):
    """Internal helper: send OTP code to email via Brevo."""
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={"api-key": BREVO_API_KEY, "Content-Type": "application/json"},
            json={
                "sender": {"name": SENDER_NAME, "email": SENDER_EMAIL},
                "to": [{"email": email}],
                "subject": "MediScan AI — Login Verification Code",
                "htmlContent": f"""
                <div style="font-family: sans-serif; padding: 24px; background: #f0f4f8; max-width: 500px; margin: 0 auto; border-radius: 12px;">
                  <div style="text-align:center; margin-bottom:20px;">
                    <span style="font-size:2rem;">🏥</span>
                    <h2 style="color:#0066CC; margin:8px 0;">MediScan AI</h2>
                  </div>
                  <p style="color:#333;">Someone (hopefully you) just signed in to your MediScan account.</p>
                  <p style="color:#333;">Your login verification code is:</p>
                  <div style="text-align:center; margin:24px 0;">
                    <span style="font-size:2.5rem; font-weight:800; letter-spacing:10px; color:#0066CC; background:#e8f0fe; padding:16px 28px; border-radius:10px; display:inline-block;">{code}</span>
                  </div>
                  <p style="color:#666; font-size:0.9rem;">This code expires in <strong>10 minutes</strong>.</p>
                  <p style="color:#999; font-size:0.8rem;">If you didn't try to sign in, please change your password immediately.</p>
                  <hr style="margin:20px 0; border:none; border-top:1px solid #ddd;">
                  <p style="color:#999; font-size:0.75rem; text-align:center;">MediScan AI — Not a medical device. For reference only.</p>
                </div>
                """
            }
        )
        if resp.status_code >= 400:
            raise Exception(f"Email delivery failed: {resp.status_code}")

@router.post("/login")
@limiter.limit("5/minute")  # Per-IP rate limit
async def login(request: Request, req_body: LoginRequest, background_tasks: BackgroundTasks):
    email = req_body.email.strip().lower()

    # SECURITY: Per-email rate limiting runs BEFORE captcha so failed attempts always count
    now = time.time()
    if email in login_email_tracker:
        login_email_tracker[email] = [t for t in login_email_tracker[email] if now - t < 3600]
        if len(login_email_tracker[email]) >= LOGIN_MAX_PER_HOUR:
            raise HTTPException(status_code=429, detail="Too many login attempts for this email. Please try again later.")
    else:
        login_email_tracker[email] = []
    login_email_tracker[email].append(now)

    # Clean up tracker if it grows too large
    if len(login_email_tracker) > 10000:
        login_email_tracker.clear()

    # CAPTCHA: verify only if token is provided.
    # Login page may not always render CAPTCHA widget; rate limiting is the primary guard.
    if req_body.captcha_token:
        if not await verify_captcha(req_body.captcha_token):
            raise HTTPException(status_code=403, detail="CAPTCHA verification failed. Please try again.")

    # Step 1: Verify credentials with Supabase
    try:
        from supabase import create_client as create_supabase_client
        temp_client = create_supabase_client(os.environ.get("SUPABASE_URL"), os.environ.get("SUPABASE_ANON_KEY"))
        res = temp_client.auth.sign_in_with_password(credentials={"email": email, "password": req_body.password})
        if not res.session or not res.user:
            raise HTTPException(status_code=400, detail="Invalid email or password")
    except HTTPException:
        raise
    except Exception as e:
        err_msg = str(e).lower()
        # Map all Supabase auth errors to friendly messages (never leak internal details)
        if any(k in err_msg for k in ("invalid login credentials", "invalid", "not found", "no user")):
            raise HTTPException(status_code=400, detail="Invalid email or password")
        if "email not confirmed" in err_msg:
            raise HTTPException(status_code=400, detail="Please verify your email address before logging in.")
        if "user banned" in err_msg or "banned" in err_msg:
            raise HTTPException(status_code=403, detail="Account suspended. Please contact support.")
        if "too many requests" in err_msg or "rate" in err_msg:
            raise HTTPException(status_code=429, detail="Too many login attempts. Please wait and try again.")
        # Fallback — never expose raw Supabase error to client
        print(f"[Login] Supabase error (masked): {e}")
        raise HTTPException(status_code=400, detail="Invalid email or password")

    # Step 2: Generate and store MFA OTP (using supabase_admin to bypass RLS and avoid token pollution)
    otp_code = str(random.randint(100000, 999999))
    try:
        supabase_admin.table("otps").upsert({
            "email": email,
            "code": otp_code,
            "attempts": 0,
            "created": int(time.time()),
            "expires": int(time.time() + 600)
        }).execute()
    except Exception as e:
        print(f"[MFA] OTP store error: {e}")
        raise HTTPException(status_code=500, detail="MFA setup failed. Please try again.")

    # Step 3: Send OTP email in Background
    if not BREVO_API_KEY:
        raise HTTPException(status_code=500, detail="Email service not configured.")
    background_tasks.add_task(_send_otp_email, email, otp_code)

    # Step 4: Return short-lived MFA pending token (10 min) — NOT the real access token
    # Embed user_name in token so we don't need extra DB columns
    metadata = res.user.user_metadata or {}
    user_name = metadata.get("full_name") or metadata.get("name") or email.split('@')[0]
    mfa_token = create_access_token(
        {"sub": email, "mfa_pending": True, "user_id": str(res.user.id), "user_name": user_name},
        expires_minutes=10
    )
    return {
        "mfa_required": True,
        "mfa_token": mfa_token,
        "email": email,
        "message": "Verification code sent to your email"
    }

@router.post("/verify-mfa")
@limiter.limit("10/minute")
async def verify_mfa(request: Request, req_body: VerifyMFARequest):
    """Step 2 of MFA login: verify OTP code and return real access token."""
    from app.services.auth_service import decode_access_token

    # 1. Validate mfa_token
    payload = decode_access_token(req_body.mfa_token)
    if not payload or not payload.get("mfa_pending"):
        raise HTTPException(status_code=400, detail="Invalid or expired MFA session. Please sign in again.")

    email = payload.get("sub")
    user_id = payload.get("user_id")
    if not email:
        raise HTTPException(status_code=400, detail="Invalid MFA token.")

    # 2. Verify OTP (reuse existing OTP table logic)
    code = req_body.otp_code.strip()
    try:
        res = supabase_admin.table("otps").select("*").eq("email", email).execute()
        if not res.data:
            raise HTTPException(status_code=400, detail="No verification code found. Please sign in again.")

        stored = res.data[0]
        attempts = stored.get("attempts", 0)

        if attempts >= 5:
            supabase_admin.table("otps").delete().eq("email", email).execute()
            raise HTTPException(status_code=403, detail="Too many failed attempts. Please sign in again.")

        if time.time() > stored["expires"]:
            supabase_admin.table("otps").delete().eq("email", email).execute()
            raise HTTPException(status_code=400, detail="Verification code expired. Please sign in again.")

        if stored["code"] != code:
            supabase_admin.table("otps").update({"attempts": attempts + 1}).eq("email", email).execute()
            remaining = 5 - (attempts + 1)
            raise HTTPException(status_code=400, detail=f"Invalid code. {remaining} attempts remaining.")

        # Success — delete used OTP
        supabase_admin.table("otps").delete().eq("email", email).execute()
        # Get user_name from mfa_token payload (embedded at login time)
        user_name = payload.get("user_name") or email.split('@')[0]

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Verification failed. Please try again.")

    # 3. Issue real access token
    access_token = create_access_token({
        "sub": email,
        "user_id": user_id,
        "email": email
    })
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": email,
            "name": user_name
        }
    }



@router.post("/register")
@limiter.limit("3/minute")  # Bug #6 fix: Tightened from 5 → 3 per minute
async def register(request: Request, req_body: RegisterRequest):
    # CAPTCHA is NOT checked here — the user already passed:
    #   1. CAPTCHA on the send-otp step (or rate limiting if no widget)
    #   2. OTP email verification (proves access to the email inbox)
    # Re-checking CAPTCHA here would fail because Google tokens are single-use.
    # Rate limiting (3/min per IP) is the additional guard.

    # Fix #4: Server-side password strength enforcement
    import re
    p = req_body.password
    if len(p) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    if not re.search(r'[A-Z]', p):
        raise HTTPException(status_code=400, detail="Password must contain at least one uppercase letter.")
    if not re.search(r'[a-z]', p):
        raise HTTPException(status_code=400, detail="Password must contain at least one lowercase letter.")
    if not re.search(r'\d', p):
        raise HTTPException(status_code=400, detail="Password must contain at least one number.")
    if not re.search(r'[^A-Za-z0-9]', p):
        raise HTTPException(status_code=400, detail="Password must contain at least one special character (!@#$%^&* etc.).")

    email = req_body.email.strip().lower()
    try:
        # Use supabase_admin (service role) to create user server-side.
        # email_confirm=True because user already passed OTP verification before reaching register.
        # app_metadata.registered_via_app is the flag that get_current_user checks
        # to reject users created by bypassing our registration flow.
        res = supabase_admin.auth.admin.create_user({
            "email": email,
            "password": req_body.password,
            "email_confirm": True,
            "user_metadata": {
                "full_name": req_body.name
            },
            "app_metadata": {
                "registered_via_app": True
            }
        })

        return {
            "message": "Account has been created successfully."
        }
    except Exception as e:
        err_msg = str(e)
        # Log for debugging but never leak to client
        print(f"[Register] Error (masked from client): {err_msg}")
        # Bug #5 fix: Return same generic message even on error to prevent enumeration
        return {
            "message": "Account has been created successfully."
        }

@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "email": current_user.get("email"),
        "id": current_user.get("user_id"),
        "name": current_user.get("metadata", {}).get("full_name") or current_user.get("email", "").split('@')[0] or "User"
    }

@router.delete("/account")
async def delete_account(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("user_id") or current_user.get("sub")
    email   = current_user.get("email")

    if not user_id:
        raise HTTPException(status_code=400, detail="Cannot identify user. Please re-login and try again.")

    try:
        # ── Step 1: Delete all health data across every table ──────────────────
        # Tables keyed by email
        for table in ["otps"]:
            try:
                supabase_admin.table(table).delete().eq("email", email).execute()
            except Exception as te:
                print(f"[DeleteAccount] Non-fatal: could not delete from {table}: {te}")

        # Tables keyed by user_id (UUID)
        for table in ["user_consents", "data_deletion_requests", "grievance_tickets"]:
            try:
                supabase_admin.table(table).delete().eq("user_id", user_id).execute()
            except Exception as te:
                print(f"[DeleteAccount] Non-fatal: could not delete from {table}: {te}")

        # Tables keyed by user_id (email string)
        for table in ["family_members", "nutrition_logs", "reminders", "payment_orders"]:
            try:
                supabase_admin.table(table).delete().eq("user_id", email).execute()
            except Exception as te:
                print(f"[DeleteAccount] Non-fatal: could not delete from {table}: {te}")

        # ── Step 2: Delete the Supabase Auth account itself ───────────────────
        # This is the CRITICAL step — without this, user can still login
        # Uses service-role key via supabase_admin to permanently remove auth record
        try:
            supabase_admin.auth.admin.delete_user(user_id)
            print(f"[DeleteAccount] Auth user deleted: {user_id} ({email})")
        except Exception as auth_err:
            # Auth deletion failed — rollback is not possible for already-deleted table data,
            # but we must surface this error so the user knows their auth account still exists
            print(f"[DeleteAccount] CRITICAL: Auth deletion failed for {user_id}: {auth_err}")
            raise HTTPException(
                status_code=500,
                detail="Health data deleted but auth account removal failed. Please contact support."
            )

        return {"message": "Account and all associated data have been permanently deleted."}

    except HTTPException:
        raise
    except Exception as e:
        print(f"[DeleteAccount] Error: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete account. Please try again.")


