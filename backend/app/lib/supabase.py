import os
from supabase import create_client, Client

def get_supabase_admin() -> Client:
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise Exception("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set")
    return create_client(url, key)

def get_supabase() -> Client:
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")
    if not url or not key:
        raise Exception("SUPABASE_URL or keys not set")
    return create_client(url, key)

try:
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")
    supabase: Client = create_client(url, key) if url and key else None
    supabase_admin: Client = create_client(url, os.environ.get("SUPABASE_SERVICE_ROLE_KEY")) if url and os.environ.get("SUPABASE_SERVICE_ROLE_KEY") else supabase
except:
    supabase = None
    supabase_admin = None
