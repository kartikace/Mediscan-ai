import { create } from 'zustand'
import toast from 'react-hot-toast'

const API_BASE = ''

// ── Token helpers — respect "keep me signed in" preference ──────────────
const TOKEN_KEY = 'mediscan_token'
const REMEMBER_KEY = 'mediscan_remember'

function saveToken(token, remember) {
  if (remember) {
    localStorage.setItem(REMEMBER_KEY, '1')
    localStorage.setItem(TOKEN_KEY, token)
    sessionStorage.removeItem(TOKEN_KEY)
  } else {
    localStorage.removeItem(REMEMBER_KEY)
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.setItem(TOKEN_KEY, token)
  }
}

function getToken() {
  // Prefer localStorage (remember me), fall back to sessionStorage
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REMEMBER_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  loading: true,

  // Initialize the session on app start
  initAuth: async () => {
    try {
      set({ loading: true })
      const token = getToken()

      if (!token) {
        set({ user: null, isAuthenticated: false, loading: false })
        return
      }

      // Try to get user info from backend with a 8s timeout
      // (Render free tier can take 30s+ on cold start)
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 8000)

        const resp = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` },
          signal: controller.signal,
        })
        clearTimeout(timeoutId)

        if (resp.ok) {
          const data = await resp.json()
          set({
            user: {
              id: data.id,
              email: data.email,
              name: data.name || data.email?.split('@')[0] || 'User',
              memberSince: 'Member'
            },
            isAuthenticated: true,
            loading: false
          })
          return
        }

        if (resp.status === 401) {
          clearToken()
          set({ user: null, isAuthenticated: false, loading: false })
          return
        }

        // 5xx or other — fall through to Supabase fallback below
        console.warn('initAuth: backend returned', resp.status)
      } catch (fetchErr) {
        // Timeout or network error — fall through to Supabase session fallback
        console.warn('initAuth: backend unreachable:', fetchErr.message)
      }

      // C-7 FIX: Removed insecure local JWT decode fallback.
      // Never trust a JWT without server-side signature verification.
      // If backend is down, user must wait or re-login.
      clearToken()
      set({ user: null, isAuthenticated: false, loading: false })

    } catch (error) {
      console.warn('initAuth: unexpected error:', error.message)
      set({ user: null, isAuthenticated: false, loading: false })
    }
  },

  login: async (email, password, captchaToken = '', rememberMe = false) => {
    const doRequest = () => fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, captcha_token: captchaToken })
    })

    let resp = await doRequest()

    // Render free tier cold-start: backend may return 502/503/504 for the first request.
    // Retry once after 3s with a friendly toast.
    if (resp.status === 502 || resp.status === 503 || resp.status === 504) {
      const tid = toast.loading('Server is waking up... please wait a moment ☕', { duration: 8000 })
      await new Promise(r => setTimeout(r, 4000))
      toast.dismiss(tid)
      resp = await doRequest()
    }

    const data = await resp.json()
    if (!resp.ok) {
      throw new Error(data.detail || 'Login failed')
    }
    // MFA required — return data so Login.jsx can show OTP screen
    if (data.mfa_required) {
      return data  // { mfa_required: true, mfa_token, email }
    }
    // Direct login (no MFA) — store token
    if (data.access_token) {
      saveToken(data.access_token, rememberMe)
      set({
        user: {
          id: data.user?.id || data.email,
          email: data.user?.email || email,
          name: data.user?.name || email.split('@')[0]
        },
        isAuthenticated: true
      })
    }
    return data
  },

  // Expose rememberMe flag for MFA verify step
  _rememberMe: false,
  setRememberMe: (val) => set({ _rememberMe: val }),

  verifyMFA: async (mfaToken, otpCode) => {
    const resp = await fetch(`${API_BASE}/api/auth/verify-mfa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mfa_token: mfaToken, otp_code: otpCode })
    })
    const data = await resp.json()
    if (!resp.ok) {
      throw new Error(data.detail || 'Verification failed')
    }
    if (data.access_token) {
      // Use the rememberMe preference stored during login step
      const remember = localStorage.getItem(REMEMBER_KEY) === '1'
      saveToken(data.access_token, remember)
      set({
        user: {
          id: data.user?.id,
          email: data.user?.email,
          name: data.user?.name || data.user?.email?.split('@')[0] || 'User'
        },
        isAuthenticated: true
      })
    }
    return data
  },


  register: async (name, email, password, captchaToken = '') => {
    const resp = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, captcha_token: captchaToken })
    })
    const data = await resp.json()
    // Bug #5 fix: Backend now returns a generic message for both new and existing emails
    // We treat HTTP 200 as success regardless — no error thrown on existing email
    if (!resp.ok) {
      throw new Error(data.detail || 'Registration failed')
    }
    return data
  },

  // Send OTP via our own backend (Brevo API) — bypasses Supabase SMTP entirely
  sendEmailOtp: async (email, captchaToken = '') => {
    const resp = await fetch(`${API_BASE}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, captcha_token: captchaToken })
    })
    const data = await resp.json()
    if (!resp.ok) {
      throw new Error(data.detail || 'Failed to send OTP')
    }
    return data
  },

  // Verify OTP via our own backend
  verifyEmailOtp: async (email, code) => {
    try {
      const resp = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      })
      
      const data = await resp.json().catch(() => null)
      console.log("OTP Verification Response:", { status: resp.status, data })

      if (!resp.ok) {
        throw new Error(data?.detail || 'Invalid OTP')
      }
      
      if (data && data.access_token) {
        const remember = localStorage.getItem(REMEMBER_KEY) === '1'
        saveToken(data.access_token, remember)
        set({ 
          user: { email, name: email.split('@')[0] }, 
          isAuthenticated: true 
        })
      }
      
      return data
    } catch (err) {
      console.error("verifyEmailOtp Error:", err)
      throw err
    }
  },

  logout: async () => {
    clearToken()
    set({ user: null, isAuthenticated: false })
  }
}))
