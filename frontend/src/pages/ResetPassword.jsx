import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate, Link } from 'react-router-dom'
import { KeyRound, Eye, EyeOff, Loader, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import Logo from '../components/ui/Logo'
import DrAI from '../components/ui/DrAI'
import { supabase } from '../lib/supabase'

export default function ResetPassword() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    // Listen for Supabase PASSWORD_RECOVERY event.
    // When user clicks the reset link in email, Supabase redirects to this page
    // with #access_token=... in the URL hash. The Supabase SDK fires a
    // PASSWORD_RECOVERY event automatically — we MUST listen for it here.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        // Session is now active — user can update their password
        setSessionReady(true)
      } else if (event === 'SIGNED_IN' && session) {
        // Also handle SIGNED_IN which fires when the hash token is consumed
        setSessionReady(true)
      }
    })

    // Also check if a valid session already exists (e.g. page refreshed after token was consumed)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSessionReady(true)
      } else {
        // No session yet — wait briefly for onAuthStateChange to fire
        // (Supabase processes the #access_token hash asynchronously)
        const timer = setTimeout(() => {
          supabase.auth.getSession().then(({ data: { session: s } }) => {
            if (!s) {
              toast.error('Invalid or expired password reset link. Please request a new one.')
              navigate('/login', { replace: true })
            }
          })
        }, 2000) // 2-second grace period for Supabase to process the hash token
        return () => clearTimeout(timer)
      }
    })

    return () => subscription.unsubscribe()
  }, [navigate])

  const getStrengthProps = (pass) => {
    if (!pass) return { label: '', color: 'transparent', width: '0%' }
    let score = 0
    if (pass.length >= 8) score++
    if (/[A-Z]/.test(pass)) score++
    if (/[0-9]/.test(pass)) score++
    if (/[^A-Za-z0-9]/.test(pass)) score++

    if (score === 0) return { label: 'Weak', color: '#D93025', width: '25%' }
    if (score === 1) return { label: 'Weak', color: '#D93025', width: '25%' }
    if (score === 2) return { label: 'Medium', color: '#FF9900', width: '50%' }
    if (score === 3) return { label: 'Strong', color: '#FFCC00', width: '75%' }
    return { label: 'Very Strong', color: '#1B8A4A', width: '100%' }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()

    if (!newPassword || !confirmPassword) {
      return toast.error('All fields are required')
    }
    if (newPassword.length < 8) {
      return toast.error('New password must be at least 8 characters')
    }
    if (!/[A-Z]/.test(newPassword)) {
      return toast.error('New password must contain at least one uppercase letter')
    }
    if (!/[0-9]/.test(newPassword)) {
      return toast.error('New password must contain at least one number')
    }
    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      return toast.error('New password must contain at least one special character')
    }
    if (newPassword !== confirmPassword) {
      return toast.error('Confirm password does not match new password')
    }

    setLoading(true)
    const toastId = toast.loading('Updating password...')

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error

      toast.success('Password reset successfully! Please sign in.', { id: toastId })
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error(err.message || 'Failed to reset password. Please try again.', { id: toastId })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>

      {/* Show spinner while waiting for Supabase to process the reset token */}
      {!sessionReady ? (
        <div style={{ textAlign: 'center' }}>
          <Loader size={36} className="spin-fast" style={{ color: '#0066CC', margin: '0 auto 12px', display: 'block' }} />
          <p style={{ fontFamily: 'Inter, sans-serif', color: '#5A6A7A', fontSize: '0.95rem' }}>Verifying reset link...</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass"
          style={{ width: '100%', maxWidth: 440, padding: '40px 32px', position: 'relative', zIndex: 10 }}
        >
          <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <Logo size={32} />
          </Link>

          <h1 className="font-head" style={{ fontSize: '1.6rem', color: '#1A2B3C', fontWeight: 800, marginBottom: 8 }}>
            Reset your password
          </h1>
          <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 24 }}>
            Enter a secure new password for your MediScan AI account.
          </p>

          <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* New Password */}
            <div>
              <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>New Password</label>
              <div style={{ position: 'relative', marginBottom: 6 }}>
                <input
                  type={showNew ? 'text' : 'password'}
                  className="input-glass"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8FA0B0', cursor: 'pointer' }}
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Meter */}
              {newPassword && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginBottom: 4 }}>
                    <span style={{ color: '#5A6A7A' }}>Password Strength:</span>
                    <span style={{ fontWeight: 600, color: getStrengthProps(newPassword).color }}>{getStrengthProps(newPassword).label}</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(0,0,0,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: getStrengthProps(newPassword).width,
                        height: '100%',
                        background: getStrengthProps(newPassword).color,
                        transition: 'all 0.3s'
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="font-mono" style={{ fontSize: '0.65rem', color: '#7A8FA0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  className="input-glass"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8FA0B0', cursor: 'pointer' }}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ marginTop: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '14px' }}
              disabled={loading}
            >
              {loading ? <Loader size={18} className="spin-fast" /> : <>Reset Password <KeyRound size={16} /></>}
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24, padding: '12px', background: 'rgba(27,138,74,0.06)', borderRadius: 8, border: '1px solid rgba(27,138,74,0.15)' }}>
            <ShieldCheck size={14} style={{ color: '#1B8A4A' }} />
            <span style={{ fontSize: '0.7rem', color: '#1B8A4A', fontWeight: 600 }}>Secure SSL Verification • Supabase Auth</span>
          </div>
        </motion.div>
      )}

      {/* Dr. AI floating mascot — always visible */}
      <DrAI mode="login" />
    </div>
  )
}
