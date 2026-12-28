import asyncio
import httpx
import os
import json
import subprocess
import time
from datetime import datetime
from github import Github

# Config
BACKEND_URL = os.getenv("BACKEND_URL")
FRONTEND_URL = os.getenv("FRONTEND_URL",
    "https://mediscanai.co.in")
TELEGRAM_TOKEN = os.getenv("TELEGRAM_TOKEN")
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")
GITHUB_REPO = os.getenv("GITHUB_REPO",
    "adi123f456/mediscan-ai")
NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
RENDER_API_KEY = os.getenv("RENDER_API_KEY")
RENDER_SERVICE_ID = os.getenv(
    "RENDER_SERVICE_ID")

gh = Github(GITHUB_TOKEN)
repo = gh.get_repo(GITHUB_REPO)

CHECK_INTERVAL = 300  # 5 minutes

# ━━━━━━━━━━━━━━━━━━━━
# PART 1: HEALTH MONITOR
# ━━━━━━━━━━━━━━━━━━━━

async def check_backend_health() -> dict:
    endpoints = [
        {"path": "/health", 
         "method": "GET",
         "expected": 200},
        {"path": "/api/symptoms/chat",
         "method": "POST",
         "body": {"message": "test",
                  "history": []},
         "expected": [200, 401, 422]},
        {"path": "/api/medicines/recommend",
         "method": "POST", 
         "body": {"condition": "test",
                  "patient_age": 30},
         "expected": [200, 401, 422]},
        {"path": "/api/emergency/check",
         "method": "POST",
         "body": {"symptoms": "test"},
         "expected": [200, 422]},
    ]
    
    results = {}
    errors = []
    
    async with httpx.AsyncClient(
        timeout=30
    ) as client:
        for ep in endpoints:
            try:
                start = time.time()
                
                if ep["method"] == "GET":
                    r = await client.get(
                        f"{BACKEND_URL}{ep['path']}"
                    )
                else:
                    r = await client.post(
                        f"{BACKEND_URL}{ep['path']}",
                        json=ep.get("body", {})
                    )
                
                latency = time.time() - start
                expected = ep["expected"]
                
                if isinstance(expected, list):
                    healthy = r.status_code \
                        in expected
                else:
                    healthy = r.status_code \
                        == expected
                
                results[ep["path"]] = {
                    "status": r.status_code,
                    "latency": round(latency, 2),
                    "healthy": healthy
                }
                
                if not healthy:
                    errors.append({
                        "endpoint": ep["path"],
                        "status": r.status_code,
                        "response": r.text[:200]
                    })
                    
            except Exception as e:
                results[ep["path"]] = {
                    "status": "TIMEOUT",
                    "healthy": False,
                    "error": str(e)
                }
                errors.append({
                    "endpoint": ep["path"],
                    "error": str(e)
                })
    
    return {
        "results": results,
        "errors": errors,
        "healthy": len(errors) == 0
    }

# ━━━━━━━━━━━━━━━━━━━━
# PART 2: FRONTEND MONITOR
# ━━━━━━━━━━━━━━━━━━━━

async def check_frontend() -> dict:
    pages = [
        "/",
        "/login",
        "/register", 
        "/terms",
        "/privacy"
    ]
    
    issues = []
    
    async with httpx.AsyncClient(
        timeout=30,
        follow_redirects=True
    ) as client:
        for page in pages:
            try:
                r = await client.get(
                    f"{FRONTEND_URL}{page}"
                )
                
                if r.status_code != 200:
                    issues.append({
                        "page": page,
                        "issue": f"Status: "
                                f"{r.status_code}",
                        "severity": "HIGH"
                    })
                
                # Check for JS errors in HTML
                if "Error" in r.text and \
                "ChunkLoadError" in r.text:
                    issues.append({
                        "page": page,
                        "issue": "JS chunk error",
                        "severity": "HIGH"
                    })
                    
            except Exception as e:
                issues.append({
                    "page": page,
                    "issue": str(e),
                    "severity": "CRITICAL"
                })
    
    return {
        "issues": issues,
        "healthy": len(issues) == 0
    }

# ━━━━━━━━━━━━━━━━━━━━
# PART 3: AI BUG ANALYZER
# ━━━━━━━━━━━━━━━━━━━━

async def analyze_bugs_with_ai(
    backend_errors: list,
    frontend_issues: list
) -> dict:
    
    all_issues = backend_errors + \
        frontend_issues
    
    if not all_issues:
        return {
            "has_bugs": False,
            "analysis": "All systems healthy"
        }
    
    prompt = f"""
    You are an expert DevOps AI for 
    MediScan AI health platform.
    
    Tech Stack:
    - Frontend: React + Vite on Vercel
    - Backend: FastAPI on Render
    - Database: Supabase
    - AI: Groq (llama-3.3-70b)
    
    Issues detected:
    {json.dumps(all_issues, indent=2)}
    
    For each issue provide:
    1. Root cause
    2. Severity (Critical/High/Medium/Low)
    3. Can it be auto-fixed? (Yes/No)
    4. If yes, exact fix code
    5. File to fix
    6. Prevention
    
    Return ONLY this JSON:
    {{
        "issues": [
            {{
                "title": "Issue name",
                "root_cause": "explanation",
                "severity": "Critical",
                "auto_fixable": true,
                "fix_code": "exact code",
                "file_path": "backend/app/...",
                "prevention": "tip"
            }}
        ],
        "immediate_action": "restart/fix/monitor",
        "summary": "brief summary"
    }}
    """
    
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Accept": "application/json"
    }
    
    payload = {
        "model": "google/gemma-3n-e4b-it",
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 2048,
        "temperature": 0.1
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://integrate.api.nvidia.com/v1/chat/completions",
            headers=headers,
            json=payload,
            timeout=60.0
        )
    
    try:
        data = response.json()
        return json.loads(data["choices"][0]["message"]["content"])
    except:
        return {
            "has_bugs": True,
            "analysis": response.text
        }

# ━━━━━━━━━━━━━━━━━━━━
# PART 4: AUTO FIX ENGINE
# ━━━━━━━━━━━━━━━━━━━━

async def auto_fix_bug(issue: dict) -> bool:
    if not issue.get("auto_fixable"):
        return False
    
    file_path = issue.get("file_path")
    fix_code = issue.get("fix_code")
    
    if not file_path or not fix_code:
        return False
    
    try:
        # Get current file from GitHub
        file = repo.get_contents(file_path)
        current_content = file.decoded_content\
            .decode()
        
        # Ask AI for exact replacement
        fix_prompt = f"""
        Current file content:
        {current_content[:3000]}
        
        Issue: {issue['title']}
        Fix needed: {fix_code}
        
        Return ONLY the complete fixed 
        file content. No explanations.
        """
        
        headers = {
            "Authorization": f"Bearer {NVIDIA_API_KEY}",
            "Accept": "application/json"
        }
        
        payload = {
            "model": "google/gemma-3n-e4b-it",
            "messages": [{"role": "user", "content": fix_prompt}],
            "max_tokens": 3000,
            "temperature": 0.1
        }
        
        async with httpx.AsyncClient() as client:
            fix_response = await client.post(
                "https://integrate.api.nvidia.com/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=60.0
            )
            
        fixed_content = fix_response.json()["choices"][0]["message"]["content"]
        
        # Push fix to GitHub
        repo.update_file(
            file_path,
            f"🤖 Auto-fix: {issue['title']}"
            f"\n\nFixed by MediScan AI Agent"
            f"\nTimestamp: {datetime.now()}",
            fixed_content,
            file.sha
        )
        
        await send_telegram(
            f"✅ Auto-fixed: {issue['title']}\n"
            f"File: {file_path}\n"
            f"Commit pushed to GitHub!"
        )
        
        return True
        
    except Exception as e:
        await send_telegram(
            f"❌ Auto-fix failed: {str(e)}\n"
            f"Manual fix needed for: "
            f"{issue['title']}"
        )
        return False

# ━━━━━━━━━━━━━━━━━━━━
# PART 5: AUTO RESTART
# ━━━━━━━━━━━━━━━━━━━━

consecutive_failures = 0

async def auto_restart():
    try:
        async with httpx.AsyncClient() as c:
            r = await c.post(
                f"https://api.render.com/v1/"
                f"services/{RENDER_SERVICE_ID}"
                f"/restart",
                headers={
                    "Authorization":
                    f"Bearer {RENDER_API_KEY}"
                }
            )
            if r.status_code == 200:
                await send_telegram(
                    "🔄 Backend auto-restarted!"
                )
                return True
    except Exception as e:
        await send_telegram(
            f"❌ Restart failed: {str(e)}"
        )
    return False

# ━━━━━━━━━━━━━━━━━━━━
# PART 6: TELEGRAM ALERTS
# ━━━━━━━━━━━━━━━━━━━━

async def send_telegram(message: str):
    try:
        async with httpx.AsyncClient() as c:
            await c.post(
                f"https://api.telegram.org/"
                f"bot{TELEGRAM_TOKEN}"
                f"/sendMessage",
                json={
                    "chat_id": TELEGRAM_CHAT_ID,
                    "text": message,
                    "parse_mode": "HTML"
                }
            )
    except Exception as e:
        print(f"Telegram error: {e}")

# ━━━━━━━━━━━━━━━━━━━━
# PART 7: WEEKLY REPORT
# ━━━━━━━━━━━━━━━━━━━━

stats = {
    "checks": 0,
    "bugs_found": 0,
    "bugs_fixed": 0,
    "restarts": 0,
    "uptime_checks": 0
}

async def weekly_report():
    uptime = (stats["uptime_checks"] / 
        max(stats["checks"], 1)) * 100
    
    report = f"""
📊 MediScan AI Weekly Report
━━━━━━━━━━━━━━━━━━━━━━━━
✅ Total Checks: {stats['checks']}
🐛 Bugs Found: {stats['bugs_found']}
🔧 Auto Fixed: {stats['bugs_fixed']}
🔄 Restarts: {stats['restarts']}
📈 Uptime: {uptime:.1f}%
⏰ {datetime.now().strftime('%Y-%m-%d')}
━━━━━━━━━━━━━━━━━━━━━━━━
    """
    await send_telegram(report)

# ━━━━━━━━━━━━━━━━━━━━
# PART 8: MAIN AGENT LOOP
# ━━━━━━━━━━━━━━━━━━━━

async def main():
    await send_telegram(
        "🤖 MediScan AI Agent Started!\n"
        "24/7 monitoring active...\n"
        f"Check interval: "
        f"{CHECK_INTERVAL//60} minutes"
    )
    
    check_count = 0
    
    while True:
        try:
            check_count += 1
            stats["checks"] += 1
            
            print(f"\n{'='*40}")
            print(f"Check #{check_count} — "
                  f"{datetime.now()}")
            
            # 1. Check backend
            backend = await \
                check_backend_health()
            
            # 2. Check frontend
            frontend = await check_frontend()
            
            # 3. Update uptime stats
            if backend["healthy"] and \
            frontend["healthy"]:
                stats["uptime_checks"] += 1
                
                # Silent success every 30 min
                if check_count % 6 == 0:
                    print("✅ All systems OK")
                
            else:
                # 4. AI analyze bugs
                analysis = await \
                    analyze_bugs_with_ai(
                        backend["errors"],
                        frontend["issues"]
                    )
                
                stats["bugs_found"] += len(
                    analysis.get("issues", [])
                )
                
                # 5. Send alert
                alert = f"""
🚨 MediScan AI Alert!
━━━━━━━━━━━━━━━━━━━━
{analysis.get('summary', 'Issues detected')}

Backend: {'✅' if backend['healthy'] 
    else '❌'}
Frontend: {'✅' if frontend['healthy'] 
    else '❌'}

Action: {analysis.get(
    'immediate_action', 'Investigate')}
⏰ {datetime.now().strftime(
    '%Y-%m-%d %H:%M:%S')}
                """
                await send_telegram(alert)
                
                # 6. Auto fix bugs
                for issue in analysis.get(
                    "issues", []
                ):
                    if issue.get("auto_fixable"):
                        fixed = await \
                            auto_fix_bug(issue)
                        if fixed:
                            stats["bugs_fixed"]\
                                += 1
                
                # 7. Auto restart if needed
                if analysis.get(
                    "immediate_action"
                ) == "restart":
                    await auto_restart()
                    stats["restarts"] += 1
                    await asyncio.sleep(60)
            
            # Weekly report
            if check_count % 2016 == 0:
                await weekly_report()
                
        except Exception as e:
            await send_telegram(
                f"⚠️ Agent error: {str(e)}"
            )
        
        await asyncio.sleep(CHECK_INTERVAL)

if __name__ == "__main__":
    asyncio.run(main())
