from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.enums import TA_LEFT

filename = 'medi_scan_audit_report.pdf'
doc = SimpleDocTemplate(filename, pagesize=letter, rightMargin=40,leftMargin=40, topMargin=40,bottomMargin=40)
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='Heading1', fontSize=16, leading=20, spaceAfter=12, spaceBefore=12, alignment=TA_LEFT))
styles.add(ParagraphStyle(name='Heading2', fontSize=14, leading=18, spaceAfter=10, spaceBefore=10, alignment=TA_LEFT))
styles.add(ParagraphStyle(name='Body', fontSize=11, leading=14, spaceAfter=8, alignment=TA_LEFT))

items = []

def add_heading(text, level=1):
    style = styles['Heading1'] if level == 1 else styles['Heading2']
    items.append(Paragraph(text, style))


def add_paragraph(text):
    items.append(Paragraph(text, styles['Body']))

add_heading('MediScan AI Codebase Security Audit')
add_paragraph('Date: June 15, 2026')
add_paragraph('This document consolidates the security audit findings for the MediScan AI codebase. It includes identified issues, severity ratings, proofs of concept, and exact code fixes where applicable.')

add_heading('Critical Findings', level=2)
add_paragraph('<b>1. Exposed API key / secret</b>')
add_paragraph('Files: backend/wait_and_test.py (line 5), backend/check_backend.py (line 4), backend/fix_render.py (line 5)')
add_paragraph('Severity: Critical')
add_paragraph('Risk: Hard-coded bearer tokens in repository allow unauthorized backend access if the repo is exposed.')
add_paragraph('Fix: Remove hard-coded token and load from environment variables dynamically. Rotate the exposed key immediately.')

add_paragraph('<b>2. CAPTCHA bypass when secret missing</b>')
add_paragraph('File: backend/app/routers/auth.py (line 48)')
add_paragraph('Severity: Critical')
add_paragraph('Risk: If RECAPTCHA_SECRET_KEY is not defined, the backend accepts all OTP requests and registration attempts without verification.')
add_paragraph('Fix: Enforce CAPTCHA configuration in production and reject requests when the secret is missing.')

add_heading('High Findings', level=2)
add_paragraph('<b>3. File upload validation can be bypassed by spoofed MIME types</b>')
add_paragraph('Files: backend/app/routers/analyze.py (line 184), backend/app/routers/second_opinion.py (line 206), backend/app/core/security.py (line 174)')
add_paragraph('Severity: High')
add_paragraph('Risk: Attackers can upload malicious files with forged Content-Type headers, bypassing MIME validation.')
add_paragraph('Fix: Validate file magic bytes or signatures in addition to MIME type, and reject invalid binary payloads.')

add_paragraph('<b>4. Support chat lacks prompt-injection filtering</b>')
add_paragraph('File: backend/app/routers/support.py (line 31)')
add_paragraph('Severity: High')
add_paragraph('Risk: Free-form user input is sent to an LLM without sanitization, allowing prompt injection to alter AI behavior.')
add_paragraph('Fix: Apply check_prompt_injection() to both the message and history before forwarding to the AI model.')

add_paragraph('<b>5. JWT secret handling is weak / can be missing</b>')
add_paragraph('File: backend/app/services/auth_service.py (lines 11-20)')
add_paragraph('Severity: High')
add_paragraph('Risk: The server can start with an ephemeral JWT secret, creating invalid token behavior and insecure authentication.')
add_paragraph('Fix: Fail startup if no JWT secret is configured, and remove the ephemeral fallback in production.')

add_paragraph('<b>6. CORS is too permissive for headers and methods</b>')
add_paragraph('File: backend/app/main.py (line 64)')
add_paragraph('Severity: High')
add_paragraph('Risk: allow_methods=["*"] and allow_headers=["*"] can permit unsafe cross-origin requests if origins are misconfigured.')
add_paragraph('Fix: Restrict allowed methods and headers to only those required by the API.')

add_heading('Medium Findings', level=2)
add_paragraph('<b>7. Sensitive error details leak in API responses</b>')
add_paragraph('Files: backend/app/routers/analyze.py (lines 125, 380), backend/app/routers/family.py (lines 35, 49, 59, 72), backend/app/routers/nutrition.py (line 149), backend/app/routers/payments.py (line 69)')
add_paragraph('Severity: Medium')
add_paragraph('Risk: Internal exception messages can reveal database errors, vendor responses, or implementation details.')
add_paragraph('Fix: Return generic user-facing messages while logging full details internally.')

add_paragraph('<b>8. Razorpay webhook handling is absent</b>')
add_paragraph('File: backend/app/routers/payments.py')
add_paragraph('Severity: Medium')
add_paragraph('Risk: Payment state may rely only on frontend callbacks, allowing spoofed confirmations.')
add_paragraph('Fix: Implement a Razorpay webhook endpoint and verify signatures.')

add_paragraph('<b>9. CAPTCHA bypass is worse than intended in production</b>')
add_paragraph('File: backend/app/routers/auth.py (line 48)')
add_paragraph('Severity: Medium')
add_paragraph('Risk: Missing CAPTCHA secret allows authentication-related endpoints to be bypassed in non-dev environments.')
add_paragraph('Fix: Only allow CAPTCHA bypass in explicit local development and enforce it otherwise.')

add_paragraph('<b>10. Prompt injection protection is incomplete</b>')
add_paragraph('Files: backend/app/routers/support.py (line 31), backend/app/routers/briefing.py (line 107)')
add_paragraph('Severity: Medium')
add_paragraph('Risk: Several AI endpoints send user or history text to LLMs without consistent injection checks.')
add_paragraph('Fix: Use check_prompt_injection() and sanitize_input() on all user-provided AI inputs.')

add_paragraph('<b>11. SessionStorage token storage still exposed to XSS</b>')
add_paragraph('File: frontend/src/lib/api.js')
add_paragraph('Severity: Medium')
add_paragraph('Risk: JWT stored in sessionStorage can be stolen if XSS exists.')
add_paragraph('Fix: Prefer httpOnly secure cookies for auth tokens, and enforce strict CSP.')

add_paragraph('<b>12. Production CORS fallback is dangerous</b>')
add_paragraph('File: backend/app/main.py (lines 29-40)')
add_paragraph('Severity: Medium')
add_paragraph('Risk: Missing CORS_ORIGINS in production falls back to localhost origins instead of failing startup.')
add_paragraph('Fix: Fail hard if CORS_ORIGINS is absent in production.')

add_heading('Low Findings', level=2)
add_paragraph('<b>13. Internal exception traceback disclosure</b>')
add_paragraph('File: backend/app/main.py (line 143)')
add_paragraph('Severity: Low')
add_paragraph('Risk: Debug mode can leak tracebacks and implementation details in API responses.')
add_paragraph('Fix: Never expose traceback or raw exception text to clients.')

add_paragraph('<b>14. CSP is minimal and may not cover external assets</b>')
add_paragraph('File: backend/app/main.py (line 101)')
add_paragraph('Severity: Low')
add_paragraph('Risk: The existing CSP directive is too broad for robust XSS mitigation.')
add_paragraph('Fix: Harden CSP with explicit script-src, style-src, img-src, and font-src directives.')

add_paragraph('<b>15. Potential stale dependency risk</b>')
add_paragraph('Files: backend/requirements.txt, frontend/package.json')
add_paragraph('Severity: Low')
add_paragraph('Risk: Older dependencies may contain known vulnerabilities.')
add_paragraph('Fix: Run dependency audit tooling and update packages as needed.')

add_heading('Important Notes', level=2)
add_paragraph('RLS policies are partially defined in supabase_migrations.sql and supabase_dpdp_schema.sql. If frontend direct Supabase access is enabled, every sensitive table must have explicit row-level security policies and no wildcard policy assumptions.')

# Add some space at the end
for _ in range(3):
    items.append(Spacer(1, 12))

doc.build(items)
print(f'Generated {filename}')
