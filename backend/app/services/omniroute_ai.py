"""
OmniRoute AI Service for MediScan AI
Local gateway at localhost:20128 | Cloud via Cloudflare tunnel
OpenAI-compatible API — auto-routes to best model (currently Grok 4.6)
"""
import os
import httpx
import logging
from typing import Optional

logger = logging.getLogger(__name__)

OMNIROUTE_API_KEY  = os.getenv("OMNIROUTE_API_KEY", "")
OMNIROUTE_API_URL  = os.getenv("OMNIROUTE_API_URL",  "http://localhost:20128/v1/chat/completions")
OMNIROUTE_CLOUD_URL = os.getenv("OMNIROUTE_CLOUD_URL", "https://toronto-hewlett-truly-greater.trycloudflare.com/v1/chat/completions")

# In production (Render), localhost won't work — use cloud URL
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
ACTIVE_URL = OMNIROUTE_CLOUD_URL if ENVIRONMENT == "production" else OMNIROUTE_API_URL


async def call_omniroute(
    messages: list,
    model: str = "auto",
    max_tokens: int = 1000,
    temperature: float = 0.3,
) -> Optional[str]:
    """
    Call OmniRoute AI gateway — uses Grok 4.6 via auto-routing.
    Local (dev): http://localhost:20128
    Cloud (prod): Cloudflare tunnel
    """
    if not OMNIROUTE_API_KEY:
        return None

    headers = {
        "Authorization": f"Bearer {OMNIROUTE_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }

    try:
        async with httpx.AsyncClient(timeout=75) as client:
            response = await client.post(ACTIVE_URL, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            used_model = data.get("model", model)
            logger.info(f"OmniRoute ✅ model={used_model} tokens={data.get('usage', {}).get('total_tokens', '?')}")
            return content

    except httpx.ConnectError:
        logger.warning(f"OmniRoute unreachable ({ACTIVE_URL}) — falling back to Groq")
        return None
    except httpx.HTTPStatusError as e:
        logger.error(f"OmniRoute HTTP {e.response.status_code}: {e.response.text[:150]}")
        return None
    except Exception as e:
        logger.error(f"OmniRoute error: {str(e)}")
        return None


async def call_omniroute_with_fallback(
    messages: list,
    model: str = "auto",
    max_tokens: int = 1000,
    temperature: float = 0.3,
) -> str:
    """
    Try OmniRoute (Grok 4.6) → fallback to Groq (Llama 3.3 70B).
    Use this everywhere instead of calling Groq directly.
    """
    result = await call_omniroute(messages, model, max_tokens, temperature)
    if result:
        return result

    logger.info("OmniRoute unavailable — falling back to Groq")
    from app.services.groq_ai import call_groq_ai_with_rag
    return await call_groq_ai_with_rag(messages, max_tokens=max_tokens)


async def call_omniroute_vision(
    image_base64: str,
    text_prompt: str,
    max_tokens: int = 1500,
) -> Optional[str]:
    """Vision model support via OmniRoute."""
    messages = [
        {
            "role": "user",
            "content": [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}},
                {"type": "text", "text": text_prompt}
            ]
        }
    ]
    return await call_omniroute(messages=messages, model="auto", max_tokens=max_tokens, temperature=0.2)
