import sys
import urllib.request
import urllib.error
import json

# Force UTF-8
sys.stdout.reconfigure(encoding='utf-8')

SUPABASE_URL = "https://jingejauqvymihcfpunu.supabase.co"
PROJ_REF = "jingejauqvymihcfpunu"
SERVICE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppbmdlamF1cXZ5bWloY2ZwdW51Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzA0NjAyMiwiZXhwIjoyMDkyNjIyMDIyfQ.CgPu4Rgdbtxpy1zwlk66I-2HmUZsO_6D_jY0AdhVOIQ"
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppbmdlamF1cXZ5bWloY2ZwdW51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNDYwMjIsImV4cCI6MjA5MjYyMjAyMn0.GcuNDAkF3U_WXDoIjwSmR6d_-5T5HOZnk_SPceaSbIc"

def call_api(url, payload=None, headers=None, method="POST"):
    data = json.dumps(payload).encode() if payload else None
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
    except Exception as ex:
        return 0, str(ex)

# ── Try Supabase pg/sql endpoint ────────────────────────────────────────────
def run_pg_sql(sql, label):
    print(f"\n[{label}]")
    # Try the pg endpoint with service role
    url = f"{SUPABASE_URL}/pg"
    h = {"Authorization": f"Bearer {SERVICE_KEY}", "Content-Type": "application/json"}
    status, body = call_api(url, {"query": sql}, h)
    if status in (200, 201):
        print(f"  OK: {body[:100]}")
        return True
    
    # Try REST rpc
    url2 = f"{SUPABASE_URL}/rest/v1/rpc/exec"
    status2, body2 = call_api(url2, {"sql": sql}, 
                               {"apikey": SERVICE_KEY, "Authorization": f"Bearer {SERVICE_KEY}",
                                "Content-Type": "application/json"})
    print(f"  Status {status}/{status2}: {body[:150]}")
    return False

# All RLS SQL as one migration
MIGRATION_SQL = [
    (
        "Enable RLS + policies on family_members",
        """
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can insert own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can update own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can delete own family members" ON public.family_members;
DROP POLICY IF EXISTS "family_select" ON public.family_members;
DROP POLICY IF EXISTS "family_insert" ON public.family_members;
DROP POLICY IF EXISTS "family_update" ON public.family_members;
DROP POLICY IF EXISTS "family_delete" ON public.family_members;

CREATE POLICY "family_select" ON public.family_members FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_insert" ON public.family_members FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "family_update" ON public.family_members FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_delete" ON public.family_members FOR DELETE USING (auth.uid()::text = user_id::text);

REVOKE ALL ON public.family_members FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;
        """
    ),
    (
        "Enable RLS + policies on nutrition_logs",
        """
ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;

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
        """
    ),
]

print("="*60)
print("Attempting RLS fixes via multiple API paths...")
print("="*60)

for label, sql in MIGRATION_SQL:
    run_pg_sql(sql.strip(), label)

# ── Verify anon access is blocked ────────────────────────────────────────────
print("\n" + "="*60)
print("VERIFY: Anon key access to family_members")
print("="*60)

verify_url = f"{SUPABASE_URL}/rest/v1/family_members?select=id&limit=1"
h = {"apikey": ANON_KEY, "Authorization": f"Bearer {ANON_KEY}"}
status, body = call_api(verify_url, None, h, method="GET")

if status in (401, 403) or body == "[]":
    print(f"SUCCESS: Anon blocked (status={status}, body={body[:50]})")
else:
    print(f"WARNING: Anon can still read! status={status}")
    print(f"  Response: {body[:200]}")
    print()
    print("  >> Manual fix needed: Go to Supabase Dashboard")
    print("     Table Editor > family_members > RLS > Enable RLS")
