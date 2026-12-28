"""
Shared rate limiter instance — import this in all routers to avoid
duplicate instances and circular import issues.
"""
from slowapi import Limiter
from fastapi import Request

def get_real_ip(request: Request):
    # Render and Vercel pass the true client IP in X-Forwarded-For.
    # However, to prevent IP spoofing, we should take the *right-most* IP 
    # (or the one appended by the trusted proxy). 
    # The safest approach for generic deployments is to rely on request.client.host 
    # unless configured otherwise, or carefully parse X-Forwarded-For.
    # For Render, the first IP in the list is typically the original client IP
    # added by Render's load balancer, but if a user spoofs it, Render appends
    # the real IP to the end. Therefore, taking the *last* IP in the chain is safer.
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        ips = [ip.strip() for ip in forwarded.split(",")]
        # Return the last IP added by the infrastructure proxy
        return ips[-1]
    return request.client.host if request.client else "127.0.0.1"

limiter = Limiter(key_func=get_real_ip)
