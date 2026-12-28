"""
Razorpay Payment Router
Handles order creation, payment verification, and plan info.
"""

import os
import hmac
import hashlib
import httpx
import base64
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from app.core.ratelimit import limiter
from app.services.auth_service import get_current_user
from app.lib.supabase import supabase_admin

router = APIRouter()

# ── Razorpay credentials ─────────────────────────────────────────
RZP_KEY_ID     = os.getenv("RAZORPAY_KEY_ID", "")
RZP_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")
RZP_BASE_URL   = "https://api.razorpay.com/v1"

# Basic-auth header for Razorpay REST API
def _rzp_headers():
    token = base64.b64encode(f"{RZP_KEY_ID}:{RZP_KEY_SECRET}".encode()).decode()
    return {
        "Authorization": f"Basic {token}",
        "Content-Type": "application/json",
    }

# ── Plans config (₹) ────────────────────────────────────────────
PLANS = {
    "free": {
        "name": "Free",
        "price": 0,
        "features": [
            "5 AI analyses / month",
            "Basic symptom checker",
            "Medicine info lookup",
            "Email support",
        ],
    },
    "pro": {
        "name": "Pro",
        "price": 49900,          # paise → ₹499/month
        "features": [
            "Unlimited AI analyses",
            "Full report analyser",
            "Drug interaction checker",
            "Mental health tools",
            "Nutrition advisor",
            "Family Vault (5 members)",
            "Priority support",
        ],
    },
    "elite": {
        "name": "Elite",
        "price": 99900,          # paise → ₹999/month
        "features": [
            "Everything in Pro",
            "Health Fingerprint AI",
            "Daily AI health briefing",
            "Vaccination tracker",
            "Second opinion AI",
            "Doctor Finder",
            "Emergency SOS",
            "Dedicated support",
        ],
    },
}

# ── Request / Response models ────────────────────────────────────
class CreateOrderRequest(BaseModel):
    plan: str          # "pro" | "elite"
    currency: str = "INR"

class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    plan: str

# ── Endpoints ────────────────────────────────────────────────────

@router.get("/plans")
async def get_plans():
    """Return available subscription plans."""
    return {"plans": PLANS}


@router.post("/create-order")
@limiter.limit("10/minute")
async def create_order(request: Request, body: CreateOrderRequest, current_user: dict = Depends(get_current_user)):
    """
    Create a Razorpay order for the selected plan.
    Requires authentication. Amount is determined server-side from PLANS dict.
    Returns order_id, amount, currency, key_id for the frontend checkout.
    """
    if body.plan not in PLANS or PLANS[body.plan]["price"] == 0:
        raise HTTPException(status_code=400, detail="Invalid or free plan selected.")

    # SECURITY: Amount is ALWAYS determined server-side — never trust client
    amount = PLANS[body.plan]["price"]
    user_email = current_user.get("email") or current_user.get("sub")

    payload = {
        "amount": amount,
        "currency": body.currency,
        "receipt": f"mediscan_{body.plan}_{os.urandom(4).hex()}",
        "notes": {"plan": body.plan, "app": "MediScan AI", "user": user_email},
    }

    async with httpx.AsyncClient() as client:
        try:
            resp = await client.post(
                f"{RZP_BASE_URL}/orders",
                json=payload,
                headers=_rzp_headers(),
                timeout=10,
            )
            resp.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise HTTPException(
                status_code=502,
                detail="Payment gateway error. Please try again.",
            )
        except Exception as exc:
            raise HTTPException(status_code=502, detail="Payment gateway unreachable.")

    order = resp.json()

    # SECURITY: Persist order server-side so verify can cross-check
    try:
        supabase_admin.table("payment_orders").insert({
            "user_id": user_email,
            "order_id": order["id"],
            "plan": body.plan,
            "amount": amount,
            "currency": body.currency,
            "status": "created",
        }).execute()
    except Exception as e:
        print(f"[PAYMENT] Warning: Could not persist order {order['id']}: {e}")
        # Don't fail the request — Razorpay order is already created

    return {
        "order_id": order["id"],
        "amount": order["amount"],
        "currency": order["currency"],
        "key_id": RZP_KEY_ID,
        "plan": body.plan,
    }


@router.post("/verify")
@limiter.limit("10/minute")
async def verify_payment(request: Request, body: VerifyPaymentRequest, current_user: dict = Depends(get_current_user)):
    """
    Verify Razorpay payment signature (HMAC-SHA256).
    Cross-checks order_id against payment_orders table.
    Updates the user's subscription plan in Supabase Auth metadata upon success.
    """
    # SECURITY: Cross-check order belongs to this user and matches plan/amount
    user_email = current_user.get("email") or current_user.get("sub")
    try:
        order_res = supabase_admin.table("payment_orders").select("*").eq("order_id", body.razorpay_order_id).execute()
        if order_res.data:
            stored_order = order_res.data[0]
            if stored_order["user_id"] != user_email:
                raise HTTPException(status_code=403, detail="Order does not belong to this user.")
            if stored_order["plan"] != body.plan:
                raise HTTPException(status_code=400, detail="Plan mismatch.")
            if stored_order["status"] == "paid":
                raise HTTPException(status_code=400, detail="Order already verified.")
    except HTTPException:
        raise
    except Exception as e:
        print(f"[PAYMENT] Order lookup warning: {e}")
        # Continue with verification even if lookup fails (table might not exist yet)

    expected_sig = hmac.new(
        RZP_KEY_SECRET.encode(),
        f"{body.razorpay_order_id}|{body.razorpay_payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, body.razorpay_signature):
        # Mark order as failed
        try:
            supabase_admin.table("payment_orders").update({"status": "failed"}).eq("order_id", body.razorpay_order_id).execute()
        except Exception:
            pass
        raise HTTPException(status_code=400, detail="Payment signature verification failed.")

    # C-4 FIX: Atomic update — only succeeds if status is still 'created'
    # This prevents race condition where two concurrent requests both verify the same payment
    try:
        atomic_update = supabase_admin.table("payment_orders").update({
            "status": "paid",
            "razorpay_payment_id": body.razorpay_payment_id,
        }).eq("order_id", body.razorpay_order_id).eq("status", "created").execute()

        if not atomic_update.data:
            # Either already paid (race condition caught!) or order not found
            raise HTTPException(status_code=400, detail="Order already processed or not found. Duplicate payment attempt blocked.")
    except HTTPException:
        raise
    except Exception as e:
        print(f"[PAYMENT] Order update warning: {e}")

    # Update user metadata in Supabase
    user_id = current_user.get("user_id")
    if user_id:
        try:
            # Fetch existing metadata to avoid overwriting other fields
            user_res = supabase_admin.auth.admin.get_user_by_id(user_id)
            metadata = user_res.user.user_metadata if user_res and user_res.user else {}
            metadata["plan"] = body.plan
            metadata["payment_id"] = body.razorpay_payment_id
            
            # Update user in Supabase Auth
            supabase_admin.auth.admin.update_user_by_id(
                user_id,
                {"user_metadata": metadata}
            )
        except Exception as e:
            print(f"[PAYMENT] Error updating user metadata for {user_id}: {e}")

    return {
        "success": True,
        "message": "Payment verified successfully and plan activated",
        "plan": body.plan,
        "payment_id": body.razorpay_payment_id,
    }

