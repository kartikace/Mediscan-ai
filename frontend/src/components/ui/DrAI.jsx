import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronRight } from 'lucide-react'

// ─── Conversation State Machine ───────────────────────────────────────────────
// Each state has: id, message, options (label + nextState), and optional skip
const STATES = {
  // ── Landing / Login page ──────────────────────────────────────────────────
  greeting: {
    id: 'greeting',
    message: "Namaste! 👋 Main hoon Dr. AI, aapka personal health guide! Kya aap MediScan pe naye hain ya pehle se member hain?",
    options: [
      { label: "Bilkul naya hoon 🆕", next: 'new_features' },
      { label: "Member hoon 🔑",      next: 'existing_welcome' },
    ],
  },
  new_features: {
    id: 'new_features',
    message: "Waah! Welcome! 🎉 MediScan AI ke top 3 features:\n\n🔬 AI Report Analyzer — PDF scan karein\n💊 Drug Interactions Checker — safe rahein\n🧠 Mental Health Advisor — 24/7 support\n\nChalo signup karein!",
    options: [
      { label: "Signup karna hai →", next: 'signup_cta' },
    ],
  },
  signup_cta: {
    id: 'signup_cta',
    message: "Perfect! Signup form mein aapka naam, email aur password bharo. Main yahan hoon help ke liye! 😊",
    options: [],
    isEnd: true,
  },
  existing_welcome: {
    id: 'existing_welcome',
    message: "Wapas aaye! 🙌 Aapki health report ready hai dekhne ke liye. Login karein aur apna dashboard check karein!",
    options: [
      { label: "Login karunga →", next: 'login_done' },
    ],
  },
  login_done: {
    id: 'login_done',
    message: "Login form mein email aur password daalein. Main abhi bhi yahan hoon! 💙",
    options: [],
    isEnd: true,
  },

  // ── Signup page flow ───────────────────────────────────────────────────────
  signup_step1: {
    id: 'signup_step1',
    message: "Apna poora naam batao 😊 (e.g. Rahul Sharma)",
    options: [
      { label: "Naam daal diya ✓", next: 'signup_step2' },
    ],
  },
  signup_step2: {
    id: 'signup_step2',
    message: "Ab apna email aur ek strong password set karo 🔐 — minimum 6 characters chahiye!",
    options: [
      { label: "Done! Agla step →", next: 'signup_step3' },
    ],
  },
  signup_step3: {
    id: 'signup_step3',
    message: "Aur ek optional sawaal: konsi health concern hai aapko mainly? (e.g. diabetes, anxiety, BP) — skip bhi kar sakte ho!",
    options: [
      { label: "Skip karta hoon →", next: 'signup_step4' },
      { label: "Batata hoon →",     next: 'signup_step4' },
    ],
  },
  signup_step4: {
    id: 'signup_step4',
    message: "Perfect! Chalein shuru karte hain aapka health journey! 🎉 Form submit karein aur apna email verify karein.",
    options: [],
    isEnd: true,
  },

  // ── Post-login personalized greeting ──────────────────────────────────────
  post_login: {
    id: 'post_login',
    message: "Wapas aaye! 🏥 Aapki health report ready hai dashboard pe — chalein dekhte hain?",
    options: [
      { label: "Dashboard kholo →", next: 'end' },
    ],
  },
  end: {
    id: 'end',
    message: "Shukriya! Main hamesha yahan hoon aapki help ke liye. Sehat ka dhyan rakho! 💙",
    options: [],
    isEnd: true,
  },
}

const LS_KEY = 'drAI_state'

// ─── Component ────────────────────────────────────────────────────────────────
export default function DrAI({ mode = 'login', userName = '' }) {
  // mode: 'login' | 'register' | 'register_step2'
  const [open, setOpen]         = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [stateId, setStateId]   = useState(() => {
    const saved = localStorage.getItem(LS_KEY)
    if (saved) return saved
    if (mode === 'register') return 'signup_step1'
    return 'greeting'
  })

  // Persist state
  useEffect(() => {
    localStorage.setItem(LS_KEY, stateId)
  }, [stateId])

  // Auto-open after 1.5s on first visit
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), 1500)
    return () => clearTimeout(timer)
  }, [])

  // Advance state when signup form moves to step2
  useEffect(() => {
    if (mode === 'register_step2' && stateId === 'signup_step1') {
      setStateId('signup_step2')
    }
  }, [mode, stateId])

  const current = STATES[stateId] || STATES.greeting

  const choose = useCallback((next) => {
    if (next === 'end' || !STATES[next]) {
      setStateId('end')
    } else {
      setStateId(next)
    }
  }, [])

  const reset = useCallback(() => {
    const initial = mode === 'register' ? 'signup_step1' : 'greeting'
    setStateId(initial)
    localStorage.removeItem(LS_KEY)
    setOpen(true)
    setDismissed(false)
  }, [mode])

  if (dismissed) return null

  return (
    <>
      {/* ── Floating Doctor Button ────────────────────────────────────────── */}
      <div
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 12,
          pointerEvents: 'none',
        }}
      >
        {/* Speech Bubble */}
        <AnimatePresence>
          {open && (
            <motion.div
              key={stateId}
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0,  scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              style={{
                pointerEvents: 'all',
                maxWidth: 280,
                background: '#fff',
                borderRadius: 16,
                boxShadow: '0 8px 32px rgba(0,102,204,0.18), 0 2px 8px rgba(0,0,0,0.08)',
                padding: '16px 18px',
                position: 'relative',
                border: '1.5px solid rgba(0,102,204,0.12)',
              }}
            >
              {/* Tail */}
              <div style={{
                position: 'absolute',
                bottom: -10,
                right: 28,
                width: 0,
                height: 0,
                borderLeft: '10px solid transparent',
                borderRight: '10px solid transparent',
                borderTop: '10px solid #fff',
                filter: 'drop-shadow(0 2px 2px rgba(0,102,204,0.1))',
              }} />
              <div style={{
                position: 'absolute',
                bottom: -12,
                right: 27,
                width: 0,
                height: 0,
                borderLeft: '11px solid transparent',
                borderRight: '11px solid transparent',
                borderTop: '12px solid rgba(0,102,204,0.12)',
                zIndex: -1,
              }} />

              {/* Close button */}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close Dr. AI"
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#9AA8B5',
                  padding: 2,
                  borderRadius: 4,
                  display: 'flex',
                }}
              >
                <X size={14} />
              </button>

              {/* Dr. AI label */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <span style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  color: '#0066CC',
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  background: 'rgba(0,102,204,0.08)',
                  padding: '2px 6px',
                  borderRadius: 4,
                }}>Dr. AI</span>
              </div>

              {/* Message */}
              <p style={{
                fontSize: '0.84rem',
                color: '#1A2B3C',
                lineHeight: 1.55,
                margin: '0 0 12px 0',
                whiteSpace: 'pre-line',
                paddingRight: 16,
              }}>
                {userName && current.message.includes('aaye') ?
                  current.message.replace('Wapas aaye!', `Wapas aaye, ${userName.split(' ')[0]}!`) :
                  current.message
                }
              </p>

              {/* Option buttons */}
              {current.options && current.options.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {current.options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => choose(opt.next)}
                      style={{
                        background: 'linear-gradient(135deg, #0066CC, #0044AA)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 8,
                        padding: '7px 12px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        fontFamily: 'Inter, sans-serif',
                        transition: 'opacity 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '0.88'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                    >
                      {opt.label}
                      <ChevronRight size={12} />
                    </button>
                  ))}
                </div>
              )}

              {/* Skip / Reset links */}
              <div style={{ marginTop: current.options?.length ? 10 : 0, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                {!current.isEnd && current.options?.length === 0 ? null : (
                  <button
                    onClick={() => setOpen(false)}
                    style={{ background: 'none', border: 'none', fontSize: '0.72rem', color: '#9AA8B5', cursor: 'pointer', padding: 0 }}
                  >
                    Skip
                  </button>
                )}
                {current.isEnd && (
                  <button
                    onClick={reset}
                    style={{ background: 'none', border: 'none', fontSize: '0.72rem', color: '#0066CC', cursor: 'pointer', padding: 0, fontWeight: 600 }}
                  >
                    Restart
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Doctor Avatar */}
        <motion.button
          onClick={() => setOpen(v => !v)}
          aria-label="Open Dr. AI assistant"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.95 }}
          style={{
            pointerEvents: 'all',
            width: 120,
            height: 120,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #E8F4FF, #C5DFF8)',
            border: '3px solid rgba(0,102,204,0.25)',
            boxShadow: '0 8px 32px rgba(0,102,204,0.25), 0 2px 8px rgba(0,0,0,0.1)',
            cursor: 'pointer',
            padding: 0,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <img
            src="/dr-ai.png"
            alt="Dr. AI"
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
            onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }}
          />
          {/* Fallback emoji avatar */}
          <div style={{
            display: 'none',
            fontSize: '2.5rem',
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #0066CC, #0044AA)',
            color: '#fff',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 800,
          }}>
            👨‍⚕️
          </div>
        </motion.button>
      </div>

      {/* ── Dismiss button ─────────────────────────────────────────────────── */}
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss Dr. AI"
        style={{
          position: 'fixed',
          bottom: 152,
          right: 28,
          zIndex: 10000,
          background: 'rgba(255,255,255,0.85)',
          border: '1px solid #E2E8F0',
          borderRadius: '50%',
          width: 22,
          height: 22,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: '#9AA8B5',
          padding: 0,
          fontSize: 10,
          lineHeight: 1,
          backdropFilter: 'blur(4px)',
        }}
        title="Hide Dr. AI"
      >
        ×
      </button>

      {/* ── Bounce + pulse keyframe styles ─────────────────────────────────── */}
      <style>{`
        @keyframes drAiBounce {
          0%, 100% { transform: translateY(0px); }
          30%       { transform: translateY(-8px); }
          60%       { transform: translateY(-4px); }
        }
        @keyframes drAiPulseRing {
          0%   { box-shadow: 0 0 0 0 rgba(0,102,204,0.35), 0 8px 32px rgba(0,102,204,0.25); }
          70%  { box-shadow: 0 0 0 14px rgba(0,102,204,0), 0 8px 32px rgba(0,102,204,0.25); }
          100% { box-shadow: 0 0 0 0 rgba(0,102,204,0), 0 8px 32px rgba(0,102,204,0.25); }
        }

        /* Apply to the doctor button */
        [aria-label="Open Dr. AI assistant"] {
          animation: drAiBounce 2.6s ease-in-out infinite,
                     drAiPulseRing 2.6s ease-in-out infinite;
        }

        /* Mobile: shrink avatar */
        @media (max-width: 600px) {
          [aria-label="Open Dr. AI assistant"] {
            width: 80px !important;
            height: 80px !important;
          }
          [aria-label="Dismiss Dr. AI"] {
            bottom: 112px !important;
          }
        }
      `}</style>
    </>
  )
}
