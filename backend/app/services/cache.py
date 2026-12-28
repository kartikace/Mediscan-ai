import hashlib
import time

cache = {}
CACHE_TTL = {
    "symptoms": 300,    # 5 min
    "medicines": 3600,  # 1 hour
    "nutrition": 3600,  # 1 hour
    "vaccines": 86400,  # 1 day
    "analyze": 0        # Never cache
}

def get_cache_key(endpoint: str, data: dict) -> str:
    content = f"{endpoint}:{str(data)}"
    return hashlib.md5(content.encode()).hexdigest()

def get_cached(key: str, ttl: int):
    if key in cache:
        if time.time() - cache[key]["time"] < ttl:
            return cache[key]["data"]
    return None

def set_cache(key: str, data: any):
    cache[key] = {
        "data": data,
        "time": time.time()
    }
