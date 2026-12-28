import { useState, useRef, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { Shield, ArrowRight, Loader, Lock, Mail, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import Logo from '../components/ui/Logo'
import ReCAPTCHA from 'react-google-recaptcha'
import { validateEmail, createRateLimiter } from '../lib/validation'
import { forgotPassword } from '../lib/api'

const rawKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
const RECAPTCHA_SITE_KEY = rawKey && !rawKey.includes('YOUR_RECAPTCHA_SITE_KEY') ? rawKey : null

const RESEND_COOLDOWN = 30  // seconds

export default function Login() {
  // ── Step 1: Credentials ──────────────────────────────────────────
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const recaptchaRef = useRef(null)

  // ── Step 2: MFA OTP ──────────────────────────────────────────────
  const [mfaStep, setMfaStep]     = useState(false)   // true = show OTP screen
  const [mfaToken, setMfaToken]   = useState('')
  const [otpCode, setOtpCode]     = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const otpInputRef = useRef(null)

  const { login, verifyMFA } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'

  // Rate limiter: max 5 login attempts per 2 minutes
  const loginLimiter = useMemo(() => createRateLimiter({ maxAttempts: 5, windowMs: 120_000 }), [])

  // ── Countdown timer for resend ─────────────────────────────────
  useEffect(() => {
    if (countdown <= 0) return
    const t = setTimeout(() => setCountdown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])

  // Focus OTP input when MFA screen appears
  useEffect(() => {
    if (mfaStep) setTimeout(() => otpInputRef.current?.focus(), 100)
  }, [mfaStep])

  // ── Handle OTP input — auto-submit when 6 digits entered ─────────
  const handleOtpChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6)
    setOtpCode(val)
  }

  // ── Step 1: Login ────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault()

    if (!loginLimiter.allow()) {
      const waitSec = Math.ceil(loginLimiter.nextAllowedIn() / 1000)
      return toast.error(`Too many attempts. Wait ${waitSec}s and try again.`)
    }

    if (!email || !password) return toast.error('Please fill in all fields')
    const emailCheck = validateEmail(email)
    if (!emailCheck.valid) return toast.error(emailCheck.error)
    if (RECAPTCHA_SITE_KEY && !captchaToken) return toast.error('Please complete the CAPTCHA')

    setLoading(true)
    try {
      const data = await login(email.trim().toLowerCase(), password, captchaToken, rememberMe)

      if (data?.mfa_required) {
        // Switch to OTP step — persist rememberMe for verifyMFA
        localStorage.setItem('mediscan_remember_pending', rememberMe ? '1' : '0')
        setMfaToken(data.mfa_token)
        setMfaStep(true)
        setCountdown(RESEND_COOLDOWN)
        toast.success('Verification code sent to your email!', { icon: '📧' })
      } else {
        toast.success('Welcome back to MediScan AI!')
        navigate(from, { replace: true })
      }
    } catch (err) {
      toast.error(err.message || 'Invalid email or password')
      recaptchaRef.current?.reset()
      setCaptchaToken('')
    } finally {
      setLoading(false)
    }
  }

  // ── Step 2: Verify MFA OTP ───────────────────────────────────────
  const handleVerifyMFA = async (e) => {
    e?.preventDefault()
    if (otpCode.length !== 6) return toast.error('Enter the 6-digit code')

    setOtpLoading(true)
    try {
      await verifyMFA(mfaToken, otpCode)
      toast.success('Welcome back to MediScan AI! 🎉')
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(err.message || 'Invalid verification code')
      setOtpCode('')
      otpInputRef.current?.focus()
    } finally {
      setOtpLoading(false)
    }
  }

  // ── Resend OTP ───────────────────────────────────────────────────
  const handleResend = async () => {
    if (countdown > 0) return
    setOtpLoading(true)
    try {
      const data = await login(email, password, captchaToken)
      if (data?.mfa_required) {
        setMfaToken(data.mfa_token)
        setOtpCode('')
        setCountdown(RESEND_COOLDOWN)
        toast.success('New verification code sent!', { icon: '📧' })
      }
    } catch (err) {
      toast.error('Could not resend code. Please go back and try again.')
    } finally {
      setOtpLoading(false)
    }
  }

  // ── Forgot Password ──────────────────────────────────────────────
  const handleForgotPassword = async () => {
    if (!email) return toast.error('Please enter your email address first')
    const emailCheck = validateEmail(email)
    if (!emailCheck.valid) return toast.error(emailCheck.error)

    const toastId = toast.loading('Sending reset link...')
    try {
      await forgotPassword(email.trim().toLowerCase())
      toast.success('Password reset email sent! Check your inbox.', { id: toastId })
    } catch (err) {
      toast.error(err.message || 'Failed to send reset email', { id: toastId })
    }
  }

  // ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <AnimatePresence mode="wait">

        {/* ── Step 1: Email + Password ─────────────────────────── */}
        {!mfaStep && (
          <motion.div
            key="credentials"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -40 }}
            className="glass"
            style={{ width: '100%', maxWidth: 440, padding: '40px 32px', position: 'relative', zIndex: 10 }}
          >
            <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
              <Logo size={32} />
            </Link>

            <h1 className="font-head" style={{ fontSize: '1.6rem', color: '#1A2B3C', fontWeight: 800, marginBottom: 8 }}>
              Welcome back
            </h1>
            <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 24 }}>
              Sign in to access your health dashboard and personalized AI features.
            </p>

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>Email Address</label>
                <input type="email" className="input-glass" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>Password</label>
                <input type="password" className="input-glass" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
                <div style={{ textAlign: 'right', marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    style={{ background: 'none', border: 'none', color: '#0066CC', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600, padding: 0 }}
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              {RECAPTCHA_SITE_KEY && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
                  <ReCAPTCHA
                    ref={recaptchaRef}
                    sitekey={RECAPTCHA_SITE_KEY}
                    onChange={token => setCaptchaToken(token || '')}
                    onExpired={() => setCaptchaToken('')}
                    onErrored={() => { setCaptchaToken(''); toast.error('CAPTCHA error, please refresh') }}
                    theme="light"
                  />
                </div>
              )}

              {/* ── Keep me signed in ──────────────────────────── */}
              <label style={{
                display: 'flex', alignItems: 'center', gap: 10,
                cursor: 'pointer', userSelect: 'none', marginTop: 2,
              }}>
                <div
                  onClick={() => setRememberMe(p => !p)}
                  style={{
                    width: 20, height: 20, borderRadius: 6, flexShrink: 0,
                    border: `2px solid ${rememberMe ? '#0066CC' : 'rgba(0,102,204,0.3)'}`,
                    background: rememberMe ? '#0066CC' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s', cursor: 'pointer',
                  }}
                >
                  {rememberMe && (
                    <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                      <path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: '0.83rem', color: '#5A6A7A' }}>
                  Keep me signed in
                </span>
              </label>

              <button
                type="submit"
                className="btn-primary"
                style={{ marginTop: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '14px' }}
                disabled={loading || (RECAPTCHA_SITE_KEY && !captchaToken)}
              >
                {loading ? <Loader size={18} className="spin-fast" /> : <>Sign In <ArrowRight size={16} /></>}
              </button>
            </form>

            <div style={{ marginTop: 24, textAlign: 'center' }}>
              <p style={{ fontSize: '0.85rem', color: '#5A6A7A' }}>
                Don't have an account?{' '}
                <Link to="/register" style={{ color: '#0066CC', fontWeight: 600, textDecoration: 'none' }}>Create one</Link>
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24, padding: '12px', background: 'rgba(27,138,74,0.06)', borderRadius: 8, border: '1px solid rgba(27,138,74,0.15)' }}>
              <Shield size={14} style={{ color: '#1B8A4A' }} />
              <span style={{ fontSize: '0.7rem', color: '#1B8A4A', fontWeight: 600 }}>HIPAA Guidelines Aligned • Two-Factor Authentication Enabled</span>
            </div>
          </motion.div>
        )}

        {/* ── Step 2: MFA OTP Verification ─────────────────────── */}
        {mfaStep && (
          <motion.div
            key="mfa"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            className="glass"
            style={{ width: '100%', maxWidth: 440, padding: '40px 32px', position: 'relative', zIndex: 10 }}
          >
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200 }}
                style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #0066CC, #0099FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}
              >
                <Lock size={28} style={{ color: '#fff' }} />
              </motion.div>
              <h1 className="font-head" style={{ fontSize: '1.5rem', color: '#1A2B3C', fontWeight: 800, marginBottom: 8 }}>
                Two-Factor Verification
              </h1>
              <p style={{ fontSize: '0.85rem', color: '#5A6A7A', lineHeight: 1.6 }}>
                We sent a 6-digit code to
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4, padding: '4px 12px', background: 'rgba(0,102,204,0.08)', borderRadius: 20, border: '1px solid rgba(0,102,204,0.2)' }}>
                <Mail size={12} style={{ color: '#0066CC' }} />
                <span style={{ fontSize: '0.82rem', color: '#0066CC', fontWeight: 600 }}>{email}</span>
              </div>
            </div>

            {/* OTP Input */}
            <form onSubmit={handleVerifyMFA} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 10, display: 'block', textAlign: 'center' }}>
                  Enter Verification Code
                </label>
                <input
                  ref={otpInputRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={otpCode}
                  onChange={handleOtpChange}
                  placeholder="000000"
                  style={{
                    width: '100%',
                    padding: '18px',
                    fontSize: '2rem',
                    fontWeight: 800,
                    textAlign: 'center',
                    letterSpacing: '12px',
                    borderRadius: 12,
                    border: '2px solid rgba(0,102,204,0.3)',
                    background: 'rgba(0,102,204,0.04)',
                    color: '#1A2B3C',
                    outline: 'none',
                    fontFamily: 'monospace',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => e.target.style.borderColor = '#0066CC'}
                  onBlur={e => e.target.style.borderColor = 'rgba(0,102,204,0.3)'}
                />
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '14px' }}
                disabled={otpLoading || otpCode.length !== 6}
              >
                {otpLoading ? <Loader size={18} className="spin-fast" /> : <>Verify & Sign In <ArrowRight size={16} /></>}
              </button>
            </form>

            {/* Resend + Back */}
            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.83rem', color: '#7A8FA0' }}>Didn't receive it?</span>
                {countdown > 0 ? (
                  <span style={{ fontSize: '0.83rem', color: '#0066CC', fontWeight: 600 }}>
                    Resend in {countdown}s
                  </span>
                ) : (
                  <button
                    onClick={handleResend}
                    disabled={otpLoading}
                    style={{ background: 'none', border: 'none', color: '#0066CC', fontSize: '0.83rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}
                  >
                    <RefreshCw size={13} /> Resend Code
                  </button>
                )}
              </div>
              <button
                onClick={() => { setMfaStep(false); setOtpCode(''); setMfaToken('') }}
                style={{ background: 'none', border: 'none', color: '#7A8FA0', fontSize: '0.8rem', cursor: 'pointer', padding: 0 }}
              >
                ← Back to Sign In
              </button>
            </div>

            {/* Security note */}
            <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 12px', background: 'rgba(27,138,74,0.06)', borderRadius: 8, border: '1px solid rgba(27,138,74,0.15)' }}>
              <Shield size={13} style={{ color: '#1B8A4A' }} />
              <span style={{ fontSize: '0.7rem', color: '#1B8A4A', fontWeight: 600 }}>Code expires in 10 minutes • Max 5 attempts</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
