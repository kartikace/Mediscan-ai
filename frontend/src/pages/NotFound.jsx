import { useNavigate, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Stethoscope, Home, ArrowLeft, LayoutDashboard, Activity, Zap } from 'lucide-react'

// ── Quick-link card data ──────────────────────────────────────────────────────
const QUICK_LINKS = [
  {
    icon: LayoutDashboard,
    label: 'Dashboard',
    desc: 'Your health overview',
    href: '/dashboard',
    color: '#0066CC',
    glow: 'rgba(0,102,204,0.25)',
  },
  {
    icon: Activity,
    label: 'Symptom Checker',
    desc: 'Check your symptoms with AI',
    href: '/symptoms',
    color: '#00C896',
    glow: 'rgba(0,200,150,0.2)',
  },
  {
    icon: Zap,
    label: 'Emergency',
    desc: 'Immediate health assistance',
    href: '/emergency',
    color: '#D93025',
    glow: 'rgba(217,48,37,0.2)',
  },
]

export default function NotFound() {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    document.title = 'Page Not Found — MediScan AI'
  }, [])

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #020818 0%, #0a1628 45%, #051020 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Inter', -apple-system, sans-serif",
      padding: 'clamp(24px, 5vw, 48px) 20px',
      position: 'relative',
      overflow: 'hidden',
    }}>

      {/* ── Animated background grid ───────────────────────────────────────── */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        backgroundImage: `
          linear-gradient(rgba(0,102,204,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,102,204,0.03) 1px, transparent 1px)
        `,
        backgroundSize: '48px 48px',
      }} />

      {/* ── Glow orbs ──────────────────────────────────────────────────────── */}
      <div style={{ position: 'fixed', top: '8%',  left: '5%',   width: 400, height: 400, background: 'radial-gradient(circle, rgba(0,102,204,0.12) 0%, transparent 65%)', borderRadius: '50%', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: '5%', right: '5%', width: 350, height: 350, background: 'radial-gradient(circle, rgba(0,200,150,0.08) 0%, transparent 65%)', borderRadius: '50%', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 600, height: 600, background: 'radial-gradient(circle, rgba(0,102,204,0.04) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none', zIndex: 0 }} />

      {/* ── Main content card ──────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 640, textAlign: 'center' }}
      >
        {/* ── Brand header ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 48 }}
        >
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: 'linear-gradient(135deg, #0066cc, #00c896)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(0,102,204,0.4)',
          }}>
            <Stethoscope size={20} color="#fff" />
          </div>
          <span style={{
            fontSize: '1.1rem', fontWeight: 700, letterSpacing: '-0.02em',
            background: 'linear-gradient(135deg, #ffffff 30%, #7bb3ff)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>MediScan AI</span>
        </motion.div>

        {/* ── Stethoscope icon (large) ──────────────────────────────────────── */}
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 20 }}
          style={{
            width: 96, height: 96, borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(0,102,204,0.18), rgba(0,102,204,0.08))',
            border: '1.5px solid rgba(0,102,204,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 28px',
            boxShadow: '0 0 40px rgba(0,102,204,0.2), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          <Stethoscope size={44} color="#4da6ff" strokeWidth={1.4} />
        </motion.div>

        {/* ── 404 Number ───────────────────────────────────────────────────── */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 18 }}
          style={{
            fontSize: 'clamp(5.5rem, 18vw, 9rem)',
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: '-0.06em',
            background: 'linear-gradient(135deg, #0066cc 0%, #4da6ff 50%, #00c896 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: 20,
            filter: 'drop-shadow(0 0 40px rgba(0,102,204,0.35))',
          }}
        >
          404
        </motion.div>

        {/* ── Title ────────────────────────────────────────────────────────── */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          style={{
            color: '#fff',
            fontSize: 'clamp(1.4rem, 4vw, 1.9rem)',
            fontWeight: 700,
            margin: '0 0 12px',
            letterSpacing: '-0.02em',
          }}
        >
          Page Not Found
        </motion.h1>

        {/* ── Subtitle with Dr. AI mention ─────────────────────────────────── */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.33 }}
          style={{
            color: 'rgba(255,255,255,0.48)',
            fontSize: 'clamp(0.9rem, 2.5vw, 1rem)',
            lineHeight: 1.75,
            margin: '0 0 40px',
            maxWidth: 400,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          Dr. AI checked everywhere —{' '}
          <span style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>
            this page doesn't exist
          </span>
          .<br />
          Try one of these instead:
        </motion.p>

        {/* ── Quick Link Cards ─────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38 }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 12,
            marginBottom: 36,
          }}
        >
          {QUICK_LINKS.map((link, i) => {
            const Icon = link.icon
            const isHov = hovered === i
            return (
              <Link
                key={link.href}
                to={link.href}
                style={{ textDecoration: 'none' }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <motion.div
                  whileHover={{ y: -4, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  style={{
                    padding: '20px 14px',
                    borderRadius: 16,
                    background: isHov
                      ? `linear-gradient(135deg, ${link.glow}, rgba(255,255,255,0.04))`
                      : 'rgba(255,255,255,0.04)',
                    border: `1.5px solid ${isHov ? link.color + '55' : 'rgba(255,255,255,0.08)'}`,
                    cursor: 'pointer',
                    transition: 'background 0.25s, border-color 0.25s',
                    boxShadow: isHov ? `0 8px 32px ${link.glow}` : 'none',
                    backdropFilter: 'blur(8px)',
                  }}
                >
                  <div style={{
                    width: 42, height: 42, borderRadius: 12,
                    background: `linear-gradient(135deg, ${link.color}22, ${link.color}11)`,
                    border: `1px solid ${link.color}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 12px',
                    transition: 'background 0.25s, border-color 0.25s',
                    boxShadow: isHov ? `0 4px 16px ${link.glow}` : 'none',
                  }}>
                    <Icon size={20} color={link.color} strokeWidth={1.8} />
                  </div>
                  <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.82rem', marginBottom: 4 }}>
                    {link.label}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.72rem', lineHeight: 1.4 }}>
                    {link.desc}
                  </div>
                </motion.div>
              </Link>
            )
          })}
        </motion.div>

        {/* ── Action Buttons ───────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44 }}
          style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}
        >
          {/* Go Back */}
          <motion.button
            whileHover={{ y: -2, boxShadow: '0 8px 28px rgba(255,255,255,0.1)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate(-1)}
            style={{
              padding: '12px 24px',
              background: 'rgba(255,255,255,0.07)',
              color: '#fff',
              border: '1.5px solid rgba(255,255,255,0.14)',
              borderRadius: 12,
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontFamily: 'Inter, sans-serif',
              backdropFilter: 'blur(8px)',
              transition: 'background 0.2s, border-color 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.11)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)' }}
          >
            <ArrowLeft size={15} />
            Go Back
          </motion.button>

          {/* Go Home */}
          <motion.button
            whileHover={{ y: -2, boxShadow: '0 8px 32px rgba(0,102,204,0.55)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/')}
            style={{
              padding: '12px 28px',
              background: 'linear-gradient(135deg, #0066cc, #0050aa)',
              color: '#fff',
              border: '1.5px solid rgba(0,120,255,0.4)',
              borderRadius: 12,
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontFamily: 'Inter, sans-serif',
              boxShadow: '0 4px 20px rgba(0,102,204,0.4)',
              transition: 'box-shadow 0.2s',
            }}
          >
            <Home size={15} />
            Go Home
          </motion.button>
        </motion.div>

        {/* ── Branding footer ──────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55 }}
          style={{ marginTop: 52, paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
            <div style={{
              width: 22, height: 22, borderRadius: 6,
              background: 'linear-gradient(135deg, #0066cc, #00c896)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Stethoscope size={12} color="#fff" />
            </div>
            <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.78rem', fontWeight: 600 }}>
              MediScan AI
            </span>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.72rem', margin: 0, lineHeight: 1.6 }}>
            AI-Powered Healthcare Platform &nbsp;•&nbsp; Error Code: 404_PAGE_NOT_FOUND
          </p>
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center', gap: 20 }}>
            {[
              { label: 'Privacy Policy', to: '/privacy' },
              { label: 'Terms of Service', to: '/terms' },
              { label: 'Support', to: '/support' },
            ].map(l => (
              <Link
                key={l.to}
                to={l.to}
                style={{ color: 'rgba(255,255,255,0.22)', fontSize: '0.7rem', textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={e => e.target.style.color = 'rgba(255,255,255,0.6)'}
                onMouseLeave={e => e.target.style.color = 'rgba(255,255,255,0.22)'}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* ── Pulse animation style ─────────────────────────────────────────── */}
      <style>{`
        @keyframes notfound-pulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50%       { opacity: 1;   transform: scale(1.05); }
        }
        @media (max-width: 500px) {
          /* Stack quick-link cards to 1 col on very small screens */
          .notfound-cards { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
