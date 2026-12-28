// DPDP Act 2023 — Consent API helpers
// All endpoints require Bearer token from authStore

// SECURITY: Use relative paths only — the Vercel proxy handles /api/* routing.
// Never hardcode the backend hostname in the frontend bundle.
let _rawAPI = '';
const API = _rawAPI;

function getAuthHeader() {
  // 1. Check sessionStorage first — this is where api.js saves the token
  const sessionToken = sessionStorage.getItem('mediscan_token')
  if (sessionToken) return `Bearer ${sessionToken}`

  // 2. Try Supabase localStorage token
  const supabaseKey = Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'))
  if (supabaseKey) {
    try {
      const session = JSON.parse(localStorage.getItem(supabaseKey))
      if (session?.access_token) return `Bearer ${session.access_token}`
    } catch {}
  }

  // 3. Fallback to any localStorage token
  const token = localStorage.getItem('token') || localStorage.getItem('access_token')
  if (token) return `Bearer ${token}`

  return ''
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(),
      ...options.headers
    }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.detail || `Request failed (${res.status})`)
  return data
}

// ── Consent endpoints ─────────────────────────────────────────

/** DPDP Section 6: Grant explicit consent */
export async function grantConsent(consent_type, version = 'v1.0') {
  return apiFetch('/api/consent/grant', {
    method: 'POST',
    body: JSON.stringify({ consent_type, version })
  })
}

/** DPDP Section 6(4): Withdraw consent (as easy as granting) */
export async function withdrawConsent(consent_type) {
  return apiFetch('/api/consent/withdraw', {
    method: 'POST',
    body: JSON.stringify({ consent_type })
  })
}

/** DPDP Section 7: Check current consent status */
export async function getConsentStatus() {
  return apiFetch('/api/consent/status')
}

// ── Data rights endpoints ─────────────────────────────────────

/** DPDP Section 11: Right to access — export all user data */
export async function exportData() {
  return apiFetch('/api/data/export')
}

/** DPDP Section 12: Right to erasure — request account deletion */
export async function requestDeletion(deletion_scope = ['all']) {
  return apiFetch('/api/data/deletion-request', {
    method: 'POST',
    body: JSON.stringify({ deletion_scope })
  })
}

// ── Grievance endpoints ───────────────────────────────────────

/** DPDP Section 13: Submit a grievance (30-day SLA) */
export async function submitGrievance(subject, description) {
  return apiFetch('/api/grievance/submit', {
    method: 'POST',
    body: JSON.stringify({ subject, description })
  })
}

/** Get status of user's grievance tickets */
export async function getGrievanceStatus() {
  return apiFetch('/api/grievance/status')
}

// ── Privacy notice ────────────────────────────────────────────

/** Get latest privacy notice (public, no auth needed) */
export async function getPrivacyNotice(lang = 'en') {
  const res = await fetch(`${API}/api/privacy-notice/latest?lang=${lang}`)
  return res.json()
}

/** Check if user has completed required consents (for ConsentGate) */
export async function hasRequiredConsents() {
  // Check localStorage cache first (valid for 24 hours)
  try {
    const cached = localStorage.getItem('mediscan_consents_ok')
    if (cached) {
      const { ok, ts } = JSON.parse(cached)
      if (ok && Date.now() - ts < 24 * 60 * 60 * 1000) return true
    }
  } catch {}

  try {
    const data = await getConsentStatus()
    const status = data.status || {}
    const ok = status.symptom_processing === true && status.report_storage === true
    // Cache positive result
    if (ok) localStorage.setItem('mediscan_consents_ok', JSON.stringify({ ok: true, ts: Date.now() }))
    return ok
  } catch (err) {
    // If backend is down (500/503/network error) — don't block the user.
    // Consent modal will still show after the modal's own grant calls succeed.
    // Returning true here prevents an infinite loop of 500 errors.
    console.warn('[ConsentGate] Backend unavailable, skipping consent check:', err?.message)
    return true
  }
}
