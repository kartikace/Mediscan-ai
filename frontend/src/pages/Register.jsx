import { useState, useRef, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { ArrowRight, Loader, CheckCircle2, ShieldCheck, X, FileText } from 'lucide-react'
import toast from 'react-hot-toast'
import Logo from '../components/ui/Logo'
import ReCAPTCHA from 'react-google-recaptcha'
import { validateEmail, validateName, validatePassword, sanitizeText, createRateLimiter } from '../lib/validation'
import AgeVerification from '../components/dpdp/AgeVerification'

const rawKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
const RECAPTCHA_SITE_KEY = rawKey && !rawKey.includes('YOUR_RECAPTCHA_SITE_KEY') ? rawKey : null

export default function Register() {
  const [step, setStep] = useState(1) // 0: Age check, 1: Info, 2: OTP
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  
  // Consent States
  const [ageConsent, setAgeConsent] = useState(false)
  const [termsConsent, setTermsConsent] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false)

  const [loading, setLoading] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const recaptchaRef = useRef(null)

  // Resend OTP states
  const [resendTimer, setResendTimer] = useState(30)
  const [resendCount, setResendCount] = useState(0)
  const [canResend, setCanResend] = useState(false)

  // Terms Modal Scroll Handler
  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    // If scrolled to bottom (with a 10px tolerance)
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      setHasScrolledToBottom(true);
    }
  }

  // OTP resend timer countdown
  useEffect(() => {
    if (step === 2) {
      if (resendTimer > 0) {
        const timer = setTimeout(() => setResendTimer(t => t - 1), 1000)
        return () => clearTimeout(timer)
      } else {
        setCanResend(true)
      }
    }
  }, [resendTimer, step])

  const handleResend = async () => {
    if (resendCount >= 3) {
      toast.error("Too many attempts. Try again after 10 minutes.")
      return
    }
    const toastId = toast.loading("Resending OTP...")
    try {
      await sendEmailOtp(email.toLowerCase(), captchaToken)
      setResendCount(c => c + 1)
      setResendTimer(30)
      setCanResend(false)
      toast.success("OTP sent successfully!", { id: toastId })
    } catch (err) {
      toast.error(err.message || "Failed to resend OTP", { id: toastId })
    }
  }

  // Rate limiter: max 3 registration attempts per 5 minutes
  const registerLimiter = useMemo(() => createRateLimiter({ maxAttempts: 3, windowMs: 300_000 }), [])
  
  const { register, sendEmailOtp, verifyEmailOtp, login } = useAuthStore()
  const navigate = useNavigate()

  const handleInitialSubmit = async (e) => {
    e.preventDefault()

    // Rate limiting
    if (!registerLimiter.allow()) {
      const waitSec = Math.ceil(registerLimiter.nextAllowedIn() / 1000)
      return toast.error(`Too many attempts. Please wait ${waitSec}s.`)
    }

    // Validate each field
    const nameCheck = validateName(name)
    if (!nameCheck.valid) return toast.error(nameCheck.error)

    const emailCheck = validateEmail(email)
    if (!emailCheck.valid) return toast.error(emailCheck.error)

    const passCheck = validatePassword(password)
    if (!passCheck.valid) return toast.error(passCheck.error)

    if (!ageConsent) return toast.error('You must confirm that you are 18 or older.')
    if (!termsConsent) return toast.error('Please read and accept the Terms & Conditions.')
    if (!captchaToken && RECAPTCHA_SITE_KEY) return toast.error('Please complete the CAPTCHA')

    setLoading(true)
    try {
      await sendEmailOtp(sanitizeText(email).toLowerCase(), captchaToken)
      setStep(2)
      setResendTimer(30)
      setCanResend(false)
      toast.success('Verification code sent to your email!')
    } catch (err) {
      toast.error(err.message)
      recaptchaRef.current?.reset()
      setCaptchaToken('')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!otp) return toast.error('Please enter the OTP')
    
    setLoading(true)
    try {
      // Step 2: Verify OTP via backend
      await verifyEmailOtp(email, otp)
      
      // Step 3: Create Supabase account (OTP verified = human proof, no CAPTCHA needed again)
      await register(name, email, password, '')
      
      toast.success('Account created successfully!')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      console.error("Registration Error:", err)
      toast.error(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: step === 0 ? '1fr' : 'minmax(300px, 460px) 1fr', gap: 60, maxWidth: 1000, width: '100%', alignItems: 'center' }}>
        
        {/* Step 0: Age Verification — DPDP Act 2023 child safety */}
        {step === 0 && (
          <div className="glass" style={{ padding: '40px 32px', maxWidth: 460, margin: '0 auto' }}>
            <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
              <Logo size={32} />
            </Link>
            <AgeVerification onVerified={() => setStep(1)} />
          </div>
        )}
        
        {/* Registration Form / OTP Step */}
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="glass"
              style={{ padding: '40px 32px', position: 'relative', zIndex: 10 }}
            >
              <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
                <Logo size={32} />
              </Link>

              <h1 className="font-head" style={{ fontSize: '1.6rem', color: '#1A2B3C', fontWeight: 800, marginBottom: 8 }}>
                Create your account
              </h1>
              <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 24 }}>
                Join MediScan AI to take control of your health today.
              </p>

              <form onSubmit={handleInitialSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>Full Name</label>
                  <input 
                    type="text"
                    className="input-glass"
                    placeholder="Rahul Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>Email</label>
                  <input 
                    type="email"
                    className="input-glass"
                    placeholder="you@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>Password</label>
                  <input 
                    type="password"
                    className="input-glass"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {/* Explicit Age Confirmation */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 8 }}>
                  <input 
                    type="checkbox" 
                    id="ageConfirm" 
                    checked={ageConsent} 
                    onChange={(e) => setAgeConsent(e.target.checked)}
                    style={{ marginTop: 4, cursor: 'pointer' }}
                  />
                  <label htmlFor="ageConfirm" style={{ fontSize: '0.75rem', color: '#1A2B3C', lineHeight: 1.4, cursor: 'pointer', fontWeight: 500 }}>
                    I confirm that I am 18 years of age or older.
                  </label>
                </div>

                {/* Terms Modal Trigger */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 4 }}>
                  <input 
                    type="checkbox" 
                    checked={termsConsent} 
                    readOnly
                    style={{ marginTop: 4, cursor: 'not-allowed', opacity: termsConsent ? 1 : 0.5 }}
                    onClick={(e) => {
                      if (!termsConsent) {
                        e.preventDefault()
                        setShowTermsModal(true)
                      }
                    }}
                  />
                  <label style={{ fontSize: '0.75rem', color: '#5A6A7A', lineHeight: 1.4 }}>
                    I have read and agree to the{' '}
                    <button 
                      type="button"
                      onClick={() => setShowTermsModal(true)}
                      style={{ background: 'none', border: 'none', color: '#0066CC', padding: 0, cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }}
                    >
                      Terms of Service & Privacy Policy
                    </button>
                    .
                  </label>
                </div>

                {/* Google reCAPTCHA v2 */}
                {RECAPTCHA_SITE_KEY && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
                    <ReCAPTCHA
                      ref={recaptchaRef}
                      sitekey={RECAPTCHA_SITE_KEY}
                      onChange={(token) => setCaptchaToken(token || '')}
                      onExpired={() => setCaptchaToken('')}
                      onErrored={() => { setCaptchaToken(''); toast.error('CAPTCHA error, please refresh') }}
                      theme="light"
                    />
                  </div>
                )}

                <button 
                  type="submit" 
                  className="btn-primary" 
                  style={{ marginTop: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '14px' }}
                  disabled={loading || (RECAPTCHA_SITE_KEY && !captchaToken) || !termsConsent || !ageConsent}
                >
                  {loading ? <Loader size={18} className="spin-fast" /> : <>Next Step <ArrowRight size={16} /></>}
                </button>
              </form>

              <div style={{ marginTop: 24, textAlign: 'center' }}>
                <p style={{ fontSize: '0.8rem', color: '#5A6A7A' }}>
                  Already have an account?{' '}
                  <Link to="/login" style={{ color: '#0066CC', fontWeight: 600, textDecoration: 'none' }}>
                    Sign in
                  </Link>
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass"
              style={{ padding: '40px 32px', position: 'relative', zIndex: 10 }}
            >
              <div style={{ textAlign: 'center', marginBottom: 32 }}>
                <div style={{ 
                  width: 60, height: 60, borderRadius: '50%', background: 'rgba(0,212,170,0.1)', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
                  color: '#00D4AA'
                }}>
                  <ShieldCheck size={32} />
                </div>
                <h1 className="font-head" style={{ fontSize: '1.4rem', color: '#1A2B3C', fontWeight: 800, marginBottom: 8 }}>
                  Verify your email
                </h1>
                <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                  Enter the 6-digit code sent to<br/>
                  <span style={{ fontWeight: 600, color: '#1A2B3C' }}>{email}</span>
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <input 
                    type="text"
                    className="input-glass"
                    placeholder="000000"
                    maxLength={6}
                    style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '10px', height: 60 }}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                </div>

                <div style={{ textAlign: 'center', fontSize: '0.85rem', marginTop: -8 }}>
                  {resendCount >= 3 ? (
                    <span style={{ color: '#D93025', fontWeight: 600 }}>Too many attempts. Try again after 10 minutes.</span>
                  ) : (
                    <>
                      <span style={{ color: '#5A6A7A' }}>Didn't receive OTP? </span>
                      {!canResend ? (
                        <span style={{ color: '#0066CC', fontWeight: 600 }}>Resend in {resendTimer}s</span>
                      ) : (
                        <button 
                          type="button"
                          onClick={handleResend}
                          style={{ 
                            background: 'none', border: 'none', color: '#0066CC', 
                            fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' 
                          }}
                        >
                          Resend OTP
                        </button>
                      )}
                    </>
                  )}
                </div>

                <button 
                  type="submit" 
                  className="btn-primary" 
                  style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '14px' }}
                  disabled={loading}
                >
                  {loading ? <Loader size={18} className="spin-fast" /> : 'Verify & Create Account'}
                </button>
              </form>

              <button 
                onClick={() => setStep(1)}
                style={{ 
                  width: '100%', marginTop: 16, background: 'none', border: 'none', 
                  color: '#7A8FA0', fontSize: '0.85rem', cursor: 'pointer' 
                }}
              >
                Go back & edit details
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info Column (Desktop only) */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="mobile-hide"
        >
          <div style={{ padding: '0 20px' }}>
            <h2 className="font-head" style={{ fontSize: '2rem', color: '#1A2B3C', fontWeight: 800, marginBottom: 20, lineHeight: 1.2 }}>
              Secure healthcare,<br/>
              <span className="gradient-text">verified via OTP.</span>
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 40 }}>
              {[
                { title: 'Email Verification', desc: 'Secure your account with 2-factor email authentication' },
                { title: 'Encrypted Data', desc: 'Your medical records are locked with banking-grade security' },
                { title: 'Instant Access', desc: 'Login anytime without remembering complex passwords' }
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: 14 }}>
                  <div style={{ marginTop: 2 }}>
                    <CheckCircle2 size={20} style={{ color: '#00D4AA' }} />
                  </div>
                  <div>
                    <h3 className="font-head" style={{ fontSize: '1.05rem', color: '#1A2B3C', fontWeight: 700, marginBottom: 4 }}>{item.title}</h3>
                    <p style={{ fontSize: '0.9rem', color: '#5A6A7A' }}>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Embedded Terms & Conditions Modal */}
      <AnimatePresence>
        {showTermsModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(26,43,60,0.6)', 
              backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex',
              alignItems: 'center', justifyContent: 'center', padding: 20
            }}
            onClick={() => setShowTermsModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{
                background: '#FFFFFF', borderRadius: 20, width: '100%', maxWidth: 700,
                maxHeight: '85vh', display: 'flex', flexDirection: 'column',
                boxShadow: '0 24px 48px rgba(0,0,0,0.2)'
              }}
            >
              {/* Modal Header */}
              <div style={{ 
                padding: '20px 24px', borderBottom: '1px solid rgba(0,0,0,0.08)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ background: 'rgba(0,102,204,0.1)', padding: 8, borderRadius: 10 }}>
                    <FileText size={20} color="#0066CC" />
                  </div>
                  <h2 className="font-head" style={{ fontSize: '1.2rem', color: '#1A2B3C', margin: 0 }}>
                    Terms of Service & Privacy
                  </h2>
                </div>
                <button 
                  onClick={() => setShowTermsModal(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#5A6A7A', padding: 4 }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body (Scrollable) */}
              <div 
                onScroll={handleScroll}
                style={{ 
                  padding: '24px 32px', overflowY: 'auto', flex: 1,
                  fontSize: '0.9rem', color: '#4A5E70', lineHeight: 1.6
                }}
              >
                <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 12 }}>1. Acceptance of Terms</h3>
                <p style={{ marginBottom: 20 }}>By creating an account or using MediScan AI, you agree to be bound by these Terms of Service. These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts of New Delhi, India.</p>

                <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 12 }}>2. Not a Medical Device & AI Disclaimer</h3>
                <p style={{ marginBottom: 20 }}><strong>MediScan AI is for educational and informational purposes only.</strong> It is NOT a medical device, nor does it provide medical diagnosis, treatment, or prescribe medication. The AI is an ASSISTANT, not a replacement for doctors. AI suggestions may be incorrect or incomplete (hallucinations). Always verify important health information with a qualified doctor.</p>

                <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 12 }}>3. Emergency Situations</h3>
                <p style={{ marginBottom: 20 }}>Do not rely on this app for emergency medical needs. In case of a medical emergency, immediately call your local emergency number (such as 108 or 112 in India) or visit the nearest hospital.</p>

                <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 12 }}>4. Data Privacy & Grievance Officer</h3>
                <p style={{ marginBottom: 20 }}>We collect symptoms, reports, and profile data to provide personalized health info. Your data is stored securely using encryption strictly within India. Health data is retained for your account lifetime plus 30 days after deletion. Our Grievance Officer (mediscanai) can be contacted at Mediscanai1107@gmail.com with a 30-day response time.</p>

                <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 12 }}>5. Limitation of Liability</h3>
                <p style={{ marginBottom: 20 }}>Under no circumstances shall MediScan AI, its developers, or affiliates be liable for any direct, indirect, incidental, consequential, or punitive damages arising out of your use of or inability to use the application. Our maximum liability shall not exceed the amount paid by you in the last 3 months or INR 500, whichever is lower. This limitation applies to the fullest extent permitted by applicable Indian law.</p>

                <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 12 }}>6. Age Policy</h3>
                <p style={{ marginBottom: 20 }}>You must be 18 years or older to use MediScan AI. Users under 18 require a parent or guardian account.</p>
                
                <div style={{ height: 40 }} /> {/* Spacer to ensure scroll triggers easily */}
                <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#8FA0B0' }}>
                  {hasScrolledToBottom ? "You have reached the end of the document." : "Please scroll to the bottom to accept."}
                </p>
              </div>

              {/* Modal Footer */}
              <div style={{ 
                padding: '16px 24px', borderTop: '1px solid rgba(0,0,0,0.08)',
                display: 'flex', justifyContent: 'flex-end', background: '#F8FAFC',
                borderBottomLeftRadius: 20, borderBottomRightRadius: 20
              }}>
                <button
                  className="btn-primary"
                  disabled={!hasScrolledToBottom}
                  style={{
                    opacity: hasScrolledToBottom ? 1 : 0.5,
                    cursor: hasScrolledToBottom ? 'pointer' : 'not-allowed',
                    padding: '12px 24px', transition: 'all 0.3s'
                  }}
                  onClick={() => {
                    setTermsConsent(true)
                    setShowTermsModal(false)
                  }}
                >
                  I Agree & Accept
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media (max-width: 900px) {
          .mobile-hide { display: none !important; }
          div[style*="grid-template-columns"] { grid-template-columns: 1fr !important; justify-content: center; }
        }
      `}</style>
    </div>
  )
}
