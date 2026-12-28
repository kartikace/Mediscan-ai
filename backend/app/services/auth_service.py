import os
import time
from typing import Dict
from jose import jwt, JWTError
from fastapi import HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET") or os.getenv("SECRET_KEY")

if not SECRET_KEY:
    import sys
    print("FATAL: Neither JWT_SECRET nor SECRET_KEY is set in environment. Cannot start securely.", file=sys.stderr)
    import uuid
    SECRET_KEY = str(uuid.uuid4())
    print(f"WARNING: Using ephemeral random key {SECRET_KEY[:8]}... — all tokens will be invalid after restart!", file=sys.stderr)

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60  # 1 hour

security = HTTPBearer()

def create_access_token(data: dict, expires_minutes: int = None):
    to_encode = data.copy()
    mins = expires_minutes if expires_minutes is not None else ACCESS_TOKEN_EXPIRE_MINUTES
    expire = time.time() + (mins * 60)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Dict:
    try:
        # Explicitly reject alg:none tokens (CVE-2025-61152)
        try:
            header = jwt.get_unverified_header(token)
            if header.get("alg", "").lower() in ("none", ""):
                print("[SECURITY] Rejected alg:none JWT — possible CVE-2025-61152 attack attempt")
                return None
        except Exception:
            return None

        decoded_token = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"verify_aud": False}
        )
        return decoded_token if decoded_token["exp"] >= time.time() else None
    except JWTError:
        return None

from app.lib.supabase import supabase

async def get_current_user(auth: HTTPAuthorizationCredentials = Security(security)):
    """
    Dependency to validate JWT (Custom or Supabase) and return user info.
    Returns a consistent dictionary with 'sub', 'user_id', and 'email'.
    """
    token = auth.credentials

    # 1. Try Custom JWT (OTP Flow)
    payload = decode_access_token(token)
    if payload:
        if "user_id" not in payload:
            payload["user_id"] = payload.get("sub")
        if "email" not in payload:
            payload["email"] = payload.get("sub")
        return payload

    # 2. Try Supabase JWT (Password Flow)
    try:
        res = supabase.auth.get_user(token)
        if res.user:
            # SECURITY: Reject users who bypassed the app's registration flow
            app_meta = res.user.app_metadata or {}
            if not app_meta.get("registered_via_app"):
                print(f"[AUTH] Rejected Supabase user {res.user.email}: missing registered_via_app flag")
                raise HTTPException(
                    status_code=401,
                    detail="Account not verified through MediScan AI. Please register via the app.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            return {
                "sub": res.user.email,
                "user_id": res.user.id,
                "email": res.user.email,
                "metadata": res.user.user_metadata
            }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Supabase auth validation failed: {e}")

    raise HTTPException(
        status_code=401,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
