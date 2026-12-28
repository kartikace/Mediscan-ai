import urllib.request
import urllib.error
import json

SUPABASE_URL = "https://jingejauqvymihcfpunu.supabase.co"
SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppbmdlamF1cXZ5bWloY2ZwdW51Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzA0NjAyMiwiZXhwIjoyMDkyNjIyMDIyfQ.CgPu4Rgdbtxpy1zwlk66I-2HmUZsO_6D_jY0AdhVOIQ"

HEADERS = {
    "apikey": SERVICE_ROLE_KEY,
    "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
}

def run_sql(sql, label):
    print(f"\n{'='*60}")
    print(f"Running: {label}")
    print(f"{'='*60}")
    url = f"{SUPABASE_URL}/rest/v1/rpc/exec_sql"
    payload = json.dumps({"query": sql}).encode()
    req = urllib.request.Request(url, data=payload, headers=HEADERS, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode()
            print(f"✅ SUCCESS: {body[:300] if body else '(no output)'}")
            return True
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"❌ HTTP {e.code}: {body[:400]}")
        return False
    except Exception as ex:
        print(f"❌ ERROR: {ex}")
        return False

def run_sql_pg(sql, label):
    """Use Supabase pg endpoint for raw SQL"""
    print(f"\n{'='*60}")
    print(f"Running: {label}")
    print(f"{'='*60}")
    url = f"{SUPABASE_URL}/pg"
    payload = json.dumps({"query": sql}).encode()
    req = urllib.request.Request(url, data=payload, headers=HEADERS, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode()
            print(f"✅ SUCCESS: {body[:300]}")
            return True
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"❌ {e.code}: {body[:300]}")
        return False

# ── STEP 1: Unlock account via REST API ──────────────────────────────────────
print("\n" + "="*60)
print("STEP 1: Unlock ankitajewellers71@gmail.com")
print("="*60)

# Get user info first
url = f"{SUPABASE_URL}/auth/v1/admin/users"
req = urllib.request.Request(url, headers=HEADERS, method="GET")
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode())
        users = data.get("users", [])
        target = None
        for u in users:
            if u.get("email") == "ankitajewellers71@gmail.com":
                target = u
                break
        
        if target:
            uid = target["id"]
            banned = target.get("banned_until")
            confirmed = target.get("email_confirmed_at")
            print(f"✅ Found user: {uid}")
            print(f"   banned_until: {banned}")
            print(f"   email_confirmed: {confirmed}")
            
            # Unlock by updating user
            unlock_url = f"{SUPABASE_URL}/auth/v1/admin/users/{uid}"
            unlock_payload = json.dumps({"ban_duration": "none"}).encode()
            unlock_req = urllib.request.Request(unlock_url, data=unlock_payload, headers=HEADERS, method="PUT")
            try:
                with urllib.request.urlopen(unlock_req, timeout=15) as r2:
                    r2.read()
                    print(f"✅ Account UNLOCKED successfully!")
            except urllib.error.HTTPError as e2:
                print(f"❌ Unlock failed: {e2.code} {e2.read().decode()[:200]}")
        else:
            print(f"⚠️  User not found in list of {len(users)} users")
            print("Emails found:", [u.get("email") for u in users[:5]])

except urllib.error.HTTPError as e:
    print(f"❌ Auth admin error: {e.code} {e.read().decode()[:300]}")
except Exception as ex:
    print(f"❌ Error: {ex}")

# ── STEP 2: family_members RLS via Supabase Management API ───────────────────
print("\n" + "="*60)
print("STEP 2: Enable RLS on family_members")
print("="*60)

PROJ_REF = "jingejauqvymihcfpunu"

# Check if we can use the Management API
mgmt_url = f"https://api.supabase.com/v1/projects/{PROJ_REF}/database/query"
sql_statements = [
    ("Enable RLS family_members", "ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;"),
    ("Drop old policies", """
DROP POLICY IF EXISTS "Users can view own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can insert own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can update own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can delete own family members" ON public.family_members;
DROP POLICY IF EXISTS "family_select" ON public.family_members;
DROP POLICY IF EXISTS "family_insert" ON public.family_members;
DROP POLICY IF EXISTS "family_update" ON public.family_members;
DROP POLICY IF EXISTS "family_delete" ON public.family_members;
"""),
    ("Create RLS policies", """
CREATE POLICY "family_select" ON public.family_members FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_insert" ON public.family_members FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "family_update" ON public.family_members FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_delete" ON public.family_members FOR DELETE USING (auth.uid()::text = user_id::text);
"""),
    ("Revoke anon access", """
REVOKE ALL ON public.family_members FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;
"""),
    ("Enable RLS nutrition_logs", "ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;"),
    ("Nutrition RLS policies", """
DROP POLICY IF EXISTS "nutrition_select" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_insert" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_update" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_delete" ON public.nutrition_logs;
CREATE POLICY "nutrition_select" ON public.nutrition_logs FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "nutrition_insert" ON public.nutrition_logs FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "nutrition_update" ON public.nutrition_logs FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "nutrition_delete" ON public.nutrition_logs FOR DELETE USING (auth.uid()::text = user_id::text);
REVOKE ALL ON public.nutrition_logs FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nutrition_logs TO authenticated;
"""),
]

for label, sql in sql_statements:
    mgmt_headers = {
        "Authorization": f"Bearer {SERVICE_ROLE_KEY}",
        "Content-Type": "application/json"
    }
    payload = json.dumps({"query": sql.strip()}).encode()
    req = urllib.request.Request(mgmt_url, data=payload, headers=mgmt_headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode()
            print(f"✅ {label}: {body[:200] if body else 'OK'}")
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"❌ {label}: HTTP {e.code} - {body[:200]}")
    except Exception as ex:
        print(f"❌ {label}: {ex}")

# ── STEP 3: Verify RLS status ─────────────────────────────────────────────────
print("\n" + "="*60)
print("STEP 3: Verify RLS enabled")
print("="*60)

verify_url = f"{SUPABASE_URL}/rest/v1/family_members?select=id&limit=1"
anon_headers = {
    "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppbmdlamF1cXZ5bWloY2ZwdW51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNDYwMjIsImV4cCI6MjA5MjYyMjAyMn0.GcuNDAkF3U_WXDoIjwSmR6d_-5T5HOZnk_SPceaSbIc",
    "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppbmdlamF1cXZ5bWloY2ZwdW51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNDYwMjIsImV4cCI6MjA5MjYyMjAyMn0.GcuNDAkF3U_WXDoIjwSmR6d_-5T5HOZnk_SPceaSbIc"
}
req = urllib.request.Request(verify_url, headers=anon_headers, method="GET")
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = resp.read().decode()
        if data == "[]" or data == "":
            print("✅ RLS WORKING: Anon key returns empty (no data exposed)")
        else:
            print(f"⚠️  WARNING: Anon key can still read data: {data[:200]}")
except urllib.error.HTTPError as e:
    body = e.read().decode()
    if e.code in (401, 403):
        print(f"✅ RLS WORKING: Anon key blocked with {e.code}")
    else:
        print(f"Status {e.code}: {body[:200]}")

print("\n" + "="*60)
print("ALL STEPS COMPLETE")
print("="*60)
