import os, json, logging, httpx
from app.services.nvidia_ai import call_nvidia_ai, stream_nvidia_ai
from app.services.omniroute_ai import call_omniroute
from app.services.rag_service import search_similar_documents

logger = logging.getLogger(__name__)

FALLBACK_MODEL = "nvidia/llama-3.1-nemotron-70b-instruct"

async def _call_groq_direct(messages: list, temperature: float = 0.1, max_tokens: int = 1500) -> str:
    """Direct call to Groq using the configured GROQ_API_KEY."""
    key = os.getenv("GROQ_API_KEY", "")
    if not key:
        return None
    url = os.getenv("GROQ_API_URL", "https://api.groq.com/openai/v1/chat/completions")
    # Using 120B model as requested by user
    model = os.getenv("GROQ_MODEL")
    if not model or model == "openai/gpt-oss-20b" or model == "llama-3.1-8b-instant":
        model = "openai/gpt-oss-120b"
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                content = data["choices"][0]["message"]["content"]
                logger.info(f"Groq Direct ✅ model={model} tokens={data.get('usage', {}).get('total_tokens', '?')}")
                return content
            else:
                logger.error(f"Groq Direct HTTP {resp.status_code}: {resp.text[:150]}")
                return None
    except Exception as e:
        logger.error(f"Groq Direct error: {e}")
        return None

async def call_groq_ai(messages: list, temperature: float = 0.1, max_tokens: int = 1500) -> str:
    """
    Tier 1: Groq Direct (openai/gpt-oss-120b - instant 1.4s response, prevents browser timeout)
    Tier 2: OmniRoute Gateway (backup)
    Tier 3: Graceful fallback
    """
    # 1. Try Groq direct first for ultra-fast (1.5s) responses
    groq_result = await _call_groq_direct(messages, temperature=temperature, max_tokens=max_tokens)
    if groq_result:
        return groq_result

    # 2. Try OmniRoute gateway
    logger.info("Groq unavailable — falling back to OmniRoute")
    result = await call_omniroute(messages, model="auto", max_tokens=max_tokens, temperature=temperature)
    if result:
        return result

    # 3. Graceful fallback
    return '{"error": "AI service temporarily busy", "medicines": [], "non_pharmacological": ["Stay hydrated and rest."], "when_to_see_doctor": "Consult a doctor if symptoms persist."}'

async def stream_groq_ai(messages: list, temperature: float = 0.3, max_tokens: int = 1024):
    """Stream response directly from Groq using SSE."""
    key = os.getenv("GROQ_API_KEY", "")
    url = os.getenv("GROQ_API_URL", "https://api.groq.com/openai/v1/chat/completions")
    # Using 120B model as requested by user
    model = os.getenv("GROQ_MODEL")
    if not model or model == "openai/gpt-oss-20b" or model == "llama-3.1-8b-instant":
        model = "openai/gpt-oss-120b"

    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "stream": True
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            async with client.stream("POST", url, headers=headers, json=payload) as response:
                if response.status_code == 200:
                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            data_str = line[6:].strip()
                            if data_str == "[DONE]":
                                break
                            try:
                                data = json.loads(data_str)
                                delta = data["choices"][0]["delta"].get("content", "")
                                if delta:
                                    yield delta
                            except Exception:
                                continue
                else:
                    logger.error(f"Groq stream HTTP {response.status_code}")
                    content = await call_groq_ai(messages, temperature=temperature, max_tokens=max_tokens)
                    if content:
                        yield content
    except Exception as e:
        logger.error(f"Groq stream error: {e}")
        content = await call_groq_ai(messages, temperature=temperature, max_tokens=max_tokens)
        if content:
            yield content

async def _inject_rag_context(messages: list, user_query: str) -> list:
    # Skip dead NVIDIA embeddings to guarantee instant <2s response times
    return messages

async def call_groq_ai_with_rag(messages: list, temperature: float = 0.1, max_tokens: int = 1500) -> str:
    user_query = ""
    for msg in reversed(messages):
        if msg.get("role") == "user":
            user_query = msg.get("content", "")
            break

    enriched_messages = await _inject_rag_context(messages, user_query)
    return await call_groq_ai(enriched_messages, temperature=temperature, max_tokens=max_tokens)

async def stream_groq_ai_with_rag(messages: list, temperature: float = 0.3, max_tokens: int = 1024):
    user_query = ""
    for msg in reversed(messages):
        if msg.get("role") == "user":
            user_query = msg.get("content", "")
            break

    enriched_messages = await _inject_rag_context(messages, user_query)
    async for chunk in stream_groq_ai(enriched_messages, temperature=temperature, max_tokens=max_tokens):
        yield chunk
