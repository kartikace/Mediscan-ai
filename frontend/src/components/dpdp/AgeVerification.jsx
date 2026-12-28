import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Calendar, AlertCircle, ShieldCheck, ArrowRight } from 'lucide-react'

/**
 * DPDP Act 2023 + IT Act — Age Verification
 * Users under 18 cannot create accounts without guardian consent.
 * This is shown as Step 0 before the registration form.
 */
export default function AgeVerification({ onVerified }) {
  const [dob, setDob] = useState('')
  const [checked, setChecked] = useState(null) // null | true | false
  const [error, setError] = useState('')

  const checkAge = () => {
    if (!dob) { setError('Please enter your date of birth'); return }
    const birth = new Date(dob)
    const today = new Date()
    const age = today.getFullYear() - birth.getFullYear() -
      (today < new Date(today.getFullYear(), birth.getMonth(), birth.getDate()) ? 1 : 0)
    if (age < 18) {
      setChecked(false)
    } else if (age > 120) {
      setError('Please enter a valid date of birth')
    } else {
      setChecked(true)
      setTimeout(() => onVerified(), 600)
    }
  }

  // Max date = 18 years ago from today
  const maxDate = new Date()
  maxDate.setFullYear(maxDate.getFullYear() - 18)
  const maxDateStr = maxDate.toISOString().split('T')[0]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
    >
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{
          width: 52, height: 52, borderRadius: '50%',
          background: 'rgba(0,212,170,0.1)', border: '2px solid rgba(0,212,170,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px'
        }}>
          <Calendar size={24} style={{ color: 'var(--teal)' }} />
        </div>
        <h2 className="font-head" style={{ fontSize: '1.4rem', marginBottom: 6 }}>Age Verification</h2>
        <p className="text-muted" style={{ fontSize: '0.82rem' }}>
          Required under DPDP Act 2023 — MediScan AI is for users 18+
        </p>
      </div>

      <AnimatePresence mode="wait">
        {checked === false ? (
          <motion.div
            key="blocked"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              padding: '20px', borderRadius: 12, textAlign: 'center',
              background: 'rgba(255,100,100,0.08)',
              border: '1px solid rgba(255,100,100,0.25)'
            }}
          >
            <AlertCircle size={32} style={{ color: '#ff8080', marginBottom: 12 }} />
            <h3 className="font-head" style={{ color: '#ff8080', fontSize: '1rem', marginBottom: 8 }}>
              Age Requirement Not Met
            </h3>
            <p style={{ fontSize: '0.83rem', color: 'var(--gray)', lineHeight: 1.6 }}>
              MediScan AI is designed for users aged <strong>18 and above</strong>.<br />
              Please ask a <strong>parent or guardian</strong> to create an account on your behalf.
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--gray)', marginTop: 12 }}>
              As per India's DPDP Act 2023, processing of minor's personal health data requires verifiable parental consent.
            </p>
          </motion.div>
        ) : checked === true ? (
          <motion.div
            key="verified"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ padding: '16px', borderRadius: 12, textAlign: 'center', background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.25)' }}
          >
            <ShieldCheck size={28} style={{ color: 'var(--teal)' }} />
            <p style={{ fontSize: '0.88rem', color: 'var(--teal)', marginTop: 8 }}>Age verified! Continuing…</p>
          </motion.div>
        ) : (
          <motion.div key="form" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="font-mono" style={{ fontSize: '0.65rem', color: 'var(--gray)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6, display: 'block' }}>
                Date of Birth
              </label>
              <input
                type="date"
                className="input-glass"
                value={dob}
                onChange={e => { setDob(e.target.value); setError('') }}
                max={maxDateStr}
                style={{ cursor: 'pointer' }}
              />
              {error && <p style={{ fontSize: '0.75rem', color: '#ff8080', marginTop: 6 }}>{error}</p>}
            </div>

            <button
              className="btn-primary"
              onClick={checkAge}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '13px' }}
            >
              Verify Age <ArrowRight size={15} />
            </button>

            <p style={{ fontSize: '0.72rem', color: 'var(--gray)', textAlign: 'center', lineHeight: 1.5 }}>
              Your date of birth is only used for age verification and is not stored permanently.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
