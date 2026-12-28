import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Suspense, lazy, useState, useEffect, useRef } from 'react'
import {
  FileText, MessageCircle, Pill, Zap, TrendingUp,
  Brain, Users, Star, ChevronRight, Shield, Heart, Activity,
  Stethoscope, Apple, Syringe, BarChart3, ArrowRight,
  CheckCircle, Play, Globe, Lock, Clock, Sparkles,
} from 'lucide-react'
import Logo from '../components/ui/Logo'

const DNAHelix = lazy(() => import('../components/3d/DNAHelix'))

/* ─── Data ─────────────────────────────────────────────── */
const features = [
  { icon: FileText,      title: 'Report Analyzer',      desc: 'Upload lab reports — AI highlights every abnormal value and explains in plain language.',     path: '/report',         color: '#4F8EF7', grad: 'from-blue-500 to-cyan-400' },
  { icon: MessageCircle, title: 'Symptom Checker',      desc: 'Describe symptoms naturally in Hindi or English. Get AI-guided possible causes instantly.',    path: '/symptoms',       color: '#A78BFA', grad: 'from-violet-500 to-purple-400' },
  { icon: Pill,          title: 'Medicine Guide',        desc: 'Dosage, side effects & Indian brand names. Jan Aushadhi generics included.',                  path: '/medicines',      color: '#34D399', grad: 'from-emerald-500 to-teal-400' },
  { icon: Zap,           title: 'Emergency Triage',      desc: 'Instant 50ms emergency detection with first-aid steps and 108/112 quick-call.',              path: '/emergency',      color: '#F87171', grad: 'from-red-500 to-rose-400' },
  { icon: TrendingUp,    title: 'Health Trends',         desc: 'Track parameters over time. AI predicts when values will cross danger thresholds.',           path: '/trends',         color: '#FBBF24', grad: 'from-amber-500 to-orange-400' },
  { icon: Brain,         title: 'Mental Health',         desc: 'PHQ-9 & GAD-7 assessments with compassionate AI support and crisis helplines.',               path: '/mental',         color: '#F472B6', grad: 'from-pink-500 to-rose-400' },
  { icon: Users,         title: 'Family Vault',          desc: 'Health records for your whole family — parents, kids, all secure in one place.',              path: '/family',         color: '#60A5FA', grad: 'from-blue-400 to-indigo-500' },
  { icon: Star,          title: 'Health Fingerprint',    desc: 'Your unique 8-dimension health radar with gamified score and improvement roadmap.',            path: '/fingerprint',    color: '#FB923C', grad: 'from-orange-400 to-amber-500' },
  { icon: Apple,         title: 'Nutrition Advisor',     desc: 'Condition-specific Indian diet plans with Ayurvedic remedies, millets, and meal schedules.',   path: '/nutrition',      color: '#4ADE80', grad: 'from-green-400 to-emerald-500' },
  { icon: Syringe,       title: 'Vaccination Tracker',   desc: "India's NIS schedule. Mark doses done, set reminders, find nearest government centres.",      path: '/vaccines',       color: '#38BDF8', grad: 'from-sky-400 to-cyan-500' },
  { icon: Activity,      title: 'Second Opinion',        desc: 'Upload prescriptions — AI reviews for consistency and flags potential drug interactions.',      path: '/second-opinion', color: '#2DD4BF', grad: 'from-teal-400 to-cyan-400' },
  { icon: Stethoscope,   title: 'Doctor Finder',         desc: '15+ specialist categories, teleconsultation links, CGHS and PMJAY resources.',               path: '/doctors',        color: '#818CF8', grad: 'from-indigo-400 to-violet-500' },
]

const stats = [
  { value: '15+',  label: 'AI Features',     icon: '🧠' },
  { value: '99.9%', label: 'Uptime',          icon: '⚡' },
  { value: '50ms', label: 'Emergency Detect', icon: '🚨' },
  { value: '2',    label: 'Languages (Hindi & Eng)', icon: '🇮🇳' },
]

const trust = [
  { icon: '🏥', label: 'WHO Guidelines',   sub: 'Evidence-based protocols' },
  { icon: '🔬', label: 'ICMR Standards',   sub: 'India-specific norms' },
  { icon: '🛡️', label: 'DPDP Act 2023',   sub: 'Full compliance' },
  { icon: '⚕️', label: 'AIIMS Protocols', sub: 'Clinical grade AI' },
]

const testimonials = [
  { name: 'Priya S.', city: 'Mumbai', text: 'Report Analyzer ne mere HbA1c report ko itna simple karke explain kiya — mujhe pehli baar samajh aaya.', stars: 5 },
  { name: 'Rajan K.', city: 'Delhi',  text: 'Emergency feature ne mere papa ki stroke ke signs immediately detect kiye. 108 call reminder ne unki jaan bacha li.', stars: 5 },
  { name: 'Ananya M.', city: 'Bangalore', text: 'Mental health chatbot se baat karke bahut sukoon mila. Bilkul judge nahi kiya, dost ki tarah suna.', stars: 5 },
]

/* ─── Animated counter ─────────────────────────────────── */
function Counter({ to, suffix = '' }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started) setStarted(true) }, { threshold: 0.3 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [started])

  useEffect(() => {
    if (!started) return
    const num = parseFloat(to)
    const dur = 1600
    const step = 16
    const inc = num / (dur / step)
    let cur = 0
    const t = setInterval(() => {
      cur = Math.min(cur + inc, num)
      setCount(Number.isInteger(num) ? Math.round(cur) : cur.toFixed(1))
      if (cur >= num) clearInterval(t)
    }, step)
    return () => clearInterval(t)
  }, [started, to])

  return <span ref={ref}>{count}{suffix}</span>
}

/* ─── Floating particle ─────────────────────────────────── */
function Particle({ style }) {
  return (
    <motion.div
      style={{
        position: 'absolute', borderRadius: '50%',
        background: 'rgba(79,142,247,0.15)',
        ...style,
      }}
      animate={{ y: [0, -30, 0], opacity: [0.3, 0.7, 0.3] }}
      transition={{ duration: 4 + Math.random() * 4, repeat: Infinity, ease: 'easeInOut', delay: Math.random() * 3 }}
    />
  )
}

/* ─── Main Component ────────────────────────────────────── */
export default function Landing() {
  const [activeTestimonial, setActiveTestimonial] = useState(0)
  const { scrollY } = useScroll()
  const heroY = useTransform(scrollY, [0, 400], [0, -60])

  useEffect(() => {
    const t = setInterval(() => setActiveTestimonial(p => (p + 1) % testimonials.length), 4000)
    return () => clearInterval(t)
  }, [])

  return (
    <div style={{ minHeight: '100vh', background: '#0F172A', overflowX: 'hidden', color: '#E2E8F0' }}>

      {/* ── Navbar ───────────────────────────────────────────── */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 5%', height: 68,
          background: 'rgba(15,23,42,0.88)',
          backdropFilter: 'blur(24px)',
          borderBottom: '1px solid rgba(79,142,247,0.12)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Logo size={36} />
        </div>
        <nav style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link to="/login">
            <button style={{
              background: 'transparent', border: '1px solid rgba(79,142,247,0.3)',
              color: '#64829A', borderRadius: 10, padding: '8px 20px',
              cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500,
              fontFamily: 'inherit', transition: 'all 0.2s',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(79,142,247,0.7)'; e.currentTarget.style.color = '#fff' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(79,142,247,0.3)'; e.currentTarget.style.color = '#64829A' }}>
              Sign In
            </button>
          </Link>
          <Link to="/register">
            <button style={{
              background: 'linear-gradient(135deg, #4F8EF7, #7C5CFC)',
              border: 'none', color: '#fff',
              borderRadius: 10, padding: '8px 22px',
              cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
              fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(79,142,247,0.35)',
              transition: 'all 0.2s',
            }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
              Get Started Free
            </button>
          </Link>
          <Link to="/emergency">
            <button style={{
              background: 'rgba(248,113,113,0.12)', color: '#F87171',
              border: '1px solid rgba(248,113,113,0.3)', padding: '8px 18px',
              borderRadius: 10, cursor: 'pointer',
              fontSize: '0.85rem', fontWeight: 700, fontFamily: 'inherit',
            }}>
              🚨 Emergency
            </button>
          </Link>
        </nav>
      </motion.header>

      {/* ── Hero ──────────────────────────────────────────────── */}
      <motion.section style={{ y: heroY, minHeight: '100vh', display: 'flex', alignItems: 'center', padding: '120px 5% 80px', position: 'relative', overflow: 'hidden' }}>

        {/* Background glow */}
        <div style={{ position: 'absolute', top: '10%', left: '20%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(79,142,247,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '30%', right: '10%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(124,92,252,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

        {/* Floating particles */}
        {[...Array(8)].map((_, i) => (
          <Particle key={i} style={{ width: 6 + i * 3, height: 6 + i * 3, top: `${10 + i * 10}%`, left: `${5 + i * 11}%` }} />
        ))}

        <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>

          {/* Left */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'rgba(79,142,247,0.1)', border: '1px solid rgba(79,142,247,0.25)',
                borderRadius: 20, padding: '6px 16px', marginBottom: 28,
              }}
            >
              <Sparkles size={13} style={{ color: '#4F8EF7' }} />
              <span style={{ fontSize: '0.72rem', color: '#4F8EF7', letterSpacing: '1.5px', fontWeight: 600 }}>INDIA'S #1 AI HEALTH ASSISTANT</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              style={{ fontSize: 'clamp(2.6rem,5vw,4rem)', lineHeight: 1.1, marginBottom: 24, fontWeight: 900 }}
            >
              Your AI{' '}
              <span style={{ background: 'linear-gradient(135deg, #4F8EF7 0%, #A78BFA 50%, #34D399 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Doctor
              </span>
              {' '}at Your Fingertips
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              style={{ fontSize: '1.05rem', lineHeight: 1.75, marginBottom: 40, maxWidth: 480, color: '#8BA0B8' }}
            >
              MediScan AI analyzes lab reports, checks symptoms, recommends medicines, and monitors your health — 24/7, in Hindi & English, free.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 52 }}
            >
              <Link to="/register">
                <button style={{
                  background: 'linear-gradient(135deg, #4F8EF7, #7C5CFC)',
                  border: 'none', color: '#fff',
                  borderRadius: 12, padding: '14px 36px',
                  cursor: 'pointer', fontSize: '1rem', fontWeight: 700,
                  fontFamily: 'inherit', boxShadow: '0 6px 24px rgba(79,142,247,0.4)',
                  transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 8,
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 32px rgba(79,142,247,0.5)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(79,142,247,0.4)' }}>
                  Start for Free <ArrowRight size={18} />
                </button>
              </Link>
              <Link to="/symptoms">
                <button style={{
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                  color: '#E2E8F0',
                  borderRadius: 12, padding: '14px 32px',
                  cursor: 'pointer', fontSize: '1rem', fontWeight: 600,
                  fontFamily: 'inherit', transition: 'all 0.2s',
                  display: 'flex', alignItems: 'center', gap: 8,
                  backdropFilter: 'blur(12px)',
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>
                  <Play size={16} /> Check Symptoms
                </button>
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}
            >
              {stats.map((s, i) => (
                <div key={i} style={{
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 14, padding: '14px 10px', textAlign: 'center',
                  backdropFilter: 'blur(12px)',
                }}>
                  <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>{s.icon}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, background: 'linear-gradient(135deg, #4F8EF7, #A78BFA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    {s.value}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: '#64829A', marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right: 3D + cards */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3, duration: 0.9 }} style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse, rgba(79,142,247,0.1) 0%, transparent 70%)', borderRadius: '50%' }} />
            <Suspense fallback={<div style={{ height: 480, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5rem' }}>🧬</div>}>
              <DNAHelix height={480} />
            </Suspense>

            {/* Floating card — lab value */}
            <motion.div animate={{ y: [-10, 10, -10] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                position: 'absolute', top: '8%', right: '-8%',
                background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 16, padding: '14px 18px',
                boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
              }}>
              <div style={{ fontSize: '0.62rem', color: '#4F8EF7', letterSpacing: 1, marginBottom: 4 }}>HEMOGLOBIN · AI ANALYSIS</div>
              <div style={{ fontSize: '1.3rem', color: '#F87171', fontWeight: 800 }}>9.2 g/dL ↓</div>
              <div style={{ fontSize: '0.6rem', color: '#64829A', marginTop: 2 }}>Normal: 12–16 g/dL · Mild Anaemia</div>
            </motion.div>

            {/* Floating card — health score */}
            <motion.div animate={{ y: [10, -10, 10] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                position: 'absolute', bottom: '12%', left: '-8%',
                background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 16, padding: '14px 18px',
                boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
              }}>
              <div style={{ fontSize: '0.62rem', color: '#34D399', letterSpacing: 1, marginBottom: 4 }}>HEALTH FINGERPRINT</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #4F8EF7, #34D399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>78 / 100</div>
              <div style={{ fontSize: '0.6rem', color: '#64829A', marginTop: 2 }}>↑ +5 pts this month · Good</div>
            </motion.div>

            {/* Floating card — emergency alert */}
            <motion.div animate={{ y: [-6, 6, -6] }} transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
              style={{
                position: 'absolute', top: '45%', right: '-12%',
                background: 'rgba(248,113,113,0.08)', backdropFilter: 'blur(20px)',
                border: '1px solid rgba(248,113,113,0.25)',
                borderRadius: 16, padding: '12px 16px',
                boxShadow: '0 8px 28px rgba(0,0,0,0.25)',
              }}>
              <div style={{ fontSize: '0.62rem', color: '#F87171', letterSpacing: 1, marginBottom: 4 }}>🚨 EMERGENCY DETECTED</div>
              <div style={{ fontSize: '0.8rem', color: '#FCA5A5', fontWeight: 600 }}>Call 108 immediately</div>
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* ── Trust Strip ──────────────────────────────────────── */}
      <section style={{ padding: '40px 5%', background: 'rgba(255,255,255,0.02)', borderTop: '1px solid rgba(255,255,255,0.08)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 24 }}>
          {trust.map((t, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: '1.8rem' }}>{t.icon}</div>
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#E2E8F0' }}>{t.label}</div>
                <div style={{ fontSize: '0.72rem', color: '#64829A' }}>{t.sub}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features Grid ────────────────────────────────────── */}
      <section style={{ padding: '100px 5%' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.2)', borderRadius: 20, padding: '6px 16px', marginBottom: 20 }}>
              <span style={{ fontSize: '0.72rem', color: '#A78BFA', letterSpacing: '1.5px', fontWeight: 600 }}>FEATURES</span>
            </div>
            <h2 style={{ fontSize: 'clamp(1.8rem,3.5vw,2.8rem)', fontWeight: 900, marginBottom: 16, color: '#E2E8F0' }}>
              Every Tool You Need,{' '}
              <span style={{ background: 'linear-gradient(135deg, #4F8EF7, #A78BFA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                In One Platform
              </span>
            </h2>
            <p style={{ fontSize: '1rem', color: '#64829A', maxWidth: 520, margin: '0 auto' }}>
              15+ AI-powered features — designed for Indian patients, rural users, and healthcare workers.
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 16 }}>
            {features.map((f, i) => {
              const Icon = f.icon
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
                  <Link to={f.path} style={{ textDecoration: 'none' }}>
                    <div style={{
                      background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(16px)',
                      borderRadius: 18, padding: 24,
                      border: '1px solid rgba(255,255,255,0.07)',
                      cursor: 'pointer', position: 'relative', overflow: 'hidden',
                      transition: 'all 0.25s', height: '100%',
                    }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.06)'
                        e.currentTarget.style.borderColor = `${f.color}40`
                        e.currentTarget.style.transform = 'translateY(-4px)'
                        e.currentTarget.style.boxShadow = `0 16px 40px rgba(0,0,0,0.3), 0 0 0 1px ${f.color}30`
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'
                        e.currentTarget.style.transform = 'none'
                        e.currentTarget.style.boxShadow = 'none'
                      }}>

                      {/* glow top bar */}
                      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, ${f.color}, transparent)` }} />

                      <div style={{
                        width: 46, height: 46, borderRadius: 12, marginBottom: 16,
                        background: `${f.color}18`, border: `1px solid ${f.color}30`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Icon size={22} style={{ color: f.color }} />
                      </div>
                      <h3 style={{ fontSize: '0.93rem', marginBottom: 8, color: '#E2E8F0', fontWeight: 700 }}>{f.title}</h3>
                      <p style={{ fontSize: '0.82rem', color: '#64829A', lineHeight: 1.6 }}>{f.desc}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 16, color: f.color, fontSize: '0.78rem', fontWeight: 600 }}>
                        <span>Try now</span><ChevronRight size={13} />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────── */}
      <section style={{ padding: '80px 5%', background: 'rgba(79,142,247,0.04)', borderTop: '1px solid rgba(79,142,247,0.1)', borderBottom: '1px solid rgba(79,142,247,0.1)' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ textAlign: 'center', marginBottom: 56 }}>
            <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 900, color: '#E2E8F0', marginBottom: 12 }}>How It Works</h2>
            <p style={{ color: '#64829A', fontSize: '1rem' }}>Sirf teen steps — aur aapki health ki puri picture clear ho jaati hai.</p>
          </motion.div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
            {[
              { n: '01', title: 'Upload or Describe', desc: 'Upload your lab report PDF/image, or simply describe your symptoms in Hindi or English.', icon: '📄' },
              { n: '02', title: 'AI Analyzes Instantly', desc: 'RAG-powered AI with Indian medical knowledge base reviews and explains everything clearly.', icon: '🤖' },
              { n: '03', title: 'Get Actionable Advice', desc: 'Receive medicines, diet, emergency alerts, and doctor referrals — all in one place.', icon: '✅' },
            ].map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }}
                style={{
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 20, padding: 32, textAlign: 'center',
                }}>
                <div style={{ fontSize: '2.4rem', marginBottom: 16 }}>{s.icon}</div>
                <div style={{ fontSize: '0.65rem', color: '#4F8EF7', letterSpacing: 2, marginBottom: 10, fontWeight: 700 }}>STEP {s.n}</div>
                <h3 style={{ fontSize: '1rem', color: '#E2E8F0', fontWeight: 700, marginBottom: 10 }}>{s.title}</h3>
                <p style={{ fontSize: '0.83rem', color: '#64829A', lineHeight: 1.6 }}>{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────── */}
      <section style={{ padding: '80px 5%' }}>
        <div style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center' }}>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ marginBottom: 48 }}>
            <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.4rem)', fontWeight: 900, color: '#E2E8F0', marginBottom: 12 }}>Real Stories</h2>
            <p style={{ color: '#64829A' }}>Log jo MediScan AI use kar chuke hain, unki baat.</p>
          </motion.div>

          <div style={{ position: 'relative', minHeight: 180 }}>
            <AnimatePresence mode="wait">
              <motion.div key={activeTestimonial}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.4 }}
                style={{
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 20, padding: '36px 40px',
                }}>
                <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>
                  {'★'.repeat(testimonials[activeTestimonial].stars)}
                </div>
                <p style={{ fontSize: '1rem', color: '#B0C4D8', lineHeight: 1.7, marginBottom: 20, fontStyle: 'italic' }}>
                  "{testimonials[activeTestimonial].text}"
                </p>
                <div style={{ fontSize: '0.85rem', color: '#4F8EF7', fontWeight: 700 }}>
                  {testimonials[activeTestimonial].name} · {testimonials[activeTestimonial].city}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
            {testimonials.map((_, i) => (
              <button key={i} onClick={() => setActiveTestimonial(i)}
                style={{
                  width: i === activeTestimonial ? 24 : 8, height: 8, borderRadius: 4, border: 'none',
                  background: i === activeTestimonial ? '#4F8EF7' : 'rgba(255,255,255,0.12)',
                  cursor: 'pointer', transition: 'all 0.3s',
                }} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Emergency Banner ─────────────────────────────────── */}
      <section style={{ padding: '32px 5%' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
            style={{
              background: 'linear-gradient(135deg, rgba(248,113,113,0.08) 0%, rgba(248,113,113,0.04) 100%)',
              border: '1px solid rgba(248,113,113,0.2)', borderRadius: 24, padding: '36px 48px',
              display: 'flex', alignItems: 'center', gap: 32, flexWrap: 'wrap',
            }}>
            <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.2, repeat: Infinity }} style={{ fontSize: '3rem' }}>❤️</motion.div>
            <div style={{ flex: 1 }}>
              <h3 style={{ color: '#F87171', marginBottom: 8, fontSize: '1.15rem', fontWeight: 800 }}>Medical Emergency?</h3>
              <p style={{ fontSize: '0.9rem', color: '#64829A', maxWidth: 480, lineHeight: 1.6 }}>
                MediScan AI instantly detects chest pain, stroke signs, seizure keywords — and shows first aid steps + emergency numbers within 50ms.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              {['108', '112'].map(n => (
                <a key={n} href={`tel:${n}`}>
                  <div style={{
                    textAlign: 'center', background: 'rgba(248,113,113,0.08)',
                    border: '1px solid rgba(248,113,113,0.25)', borderRadius: 14, padding: '12px 22px', cursor: 'pointer',
                  }}>
                    <div style={{ color: '#F87171', fontSize: '1.5rem', fontWeight: 900 }}>{n}</div>
                    <div style={{ fontSize: '0.65rem', color: '#64829A' }}>{n === '108' ? 'Ambulance' : 'Emergency'}</div>
                  </div>
                </a>
              ))}
              <Link to="/emergency">
                <button style={{
                  background: 'linear-gradient(135deg, #F87171, #DC2626)', color: 'white', border: 'none',
                  borderRadius: 12, padding: '14px 28px', cursor: 'pointer',
                  fontSize: '0.9rem', fontWeight: 700, fontFamily: 'inherit',
                  boxShadow: '0 6px 24px rgba(248,113,113,0.35)', transition: 'all 0.2s',
                }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
                  Open Emergency Mode →
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── CTA Section ───────────────────────────────────────── */}
      <section style={{ padding: '100px 5%' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div style={{
              background: 'linear-gradient(135deg, rgba(79,142,247,0.06), rgba(124,92,252,0.06))',
              border: '1px solid rgba(79,142,247,0.15)', borderRadius: 28, padding: '64px 48px',
              position: 'relative', overflow: 'hidden',
            }}>
              <div style={{ position: 'absolute', top: '-40%', left: '30%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(79,142,247,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
              <h2 style={{ fontSize: 'clamp(1.8rem,3.5vw,3rem)', fontWeight: 900, color: '#E2E8F0', marginBottom: 16 }}>
                Apni Health Ko{' '}
                <span style={{ background: 'linear-gradient(135deg, #4F8EF7, #A78BFA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  Samjhein
                </span>
              </h2>
              <p style={{ fontSize: '1rem', color: '#64829A', marginBottom: 36, lineHeight: 1.7 }}>
                Join thousands of Indians who use MediScan AI to understand their health better. Free. Always.
              </p>
              <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/register">
                  <button style={{
                    background: 'linear-gradient(135deg, #4F8EF7, #7C5CFC)',
                    border: 'none', color: '#fff', borderRadius: 12, padding: '15px 40px',
                    cursor: 'pointer', fontSize: '1rem', fontWeight: 700, fontFamily: 'inherit',
                    boxShadow: '0 8px 28px rgba(79,142,247,0.4)', transition: 'all 0.2s',
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 36px rgba(79,142,247,0.5)' }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 8px 28px rgba(79,142,247,0.4)' }}>
                    Get Started — It's Free <ArrowRight size={18} />
                  </button>
                </Link>
                <Link to="/login">
                  <button style={{
                    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                    color: '#64829A', borderRadius: 12, padding: '15px 36px',
                    cursor: 'pointer', fontSize: '1rem', fontWeight: 600, fontFamily: 'inherit',
                    transition: 'all 0.2s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>
                    Sign In
                  </button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer style={{ padding: '40px 5% 32px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20, marginBottom: 28 }}>
            <Logo size={32} />
            <div style={{ display: 'flex', gap: 24 }}>
              {[['Privacy', '/privacy'], ['Terms', '/terms'], ['Emergency', '/emergency'], ['Login', '/login']].map(([label, path]) => (
                <Link key={label} to={path} style={{ color: '#64829A', fontSize: '0.83rem', textDecoration: 'none', transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#4F8EF7'}
                  onMouseLeave={e => e.currentTarget.style.color = '#64829A'}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)',
            borderRadius: 8, padding: '8px 16px', marginBottom: 16,
          }}>
            <span style={{ fontSize: '0.78rem', color: '#B45309' }}>
              ⚠️ MediScan AI provides health information only. Not a medical device. Does not diagnose or prescribe. Always consult a qualified doctor.
            </span>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#3A5066' }}>
            © 2025 MediScan AI · Powered by NVIDIA NIM + Groq · Built for India's 1.4 billion
          </p>
        </div>
      </footer>

    </div>
  )
}
