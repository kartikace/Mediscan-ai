import { useState } from 'react'
import { motion } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'

/* ── tiny data ─────────────────────────────────────────────── */
const LAYERS = [
  {
    id: 'user',
    label: 'User / Client',
    sublabel: 'Browser • Mobile • PWA',
    icon: '👤',
    color: '#0066CC',
    bg: 'rgba(0,102,204,0.07)',
    border: 'rgba(0,102,204,0.25)',
    nodes: [
      { name: 'React 19 SPA', tag: 'Frontend', icon: '⚛️', detail: 'Vite build · Lazy-loaded routes · Framer Motion animations' },
      { name: 'PWA Ready', tag: 'Progressive', icon: '📱', detail: 'Offline-capable · Mobile responsive · Touch-optimised UI' },
    ],
  },
  {
    id: 'dns',
    label: 'DNS & Delivery',
    sublabel: 'GoDaddy → Vercel Edge',
    icon: '🌐',
    color: '#7B5EA7',
    bg: 'rgba(123,94,167,0.07)',
    border: 'rgba(123,94,167,0.25)',
    nodes: [
      { name: 'GoDaddy DNS', tag: 'Domain', icon: '🌍', detail: 'mediscanai.co.in · A-record → Vercel Edge IPs · Sub-domain routing' },
      { name: 'Vercel Edge', tag: 'CDN', icon: '⚡', detail: 'Global CDN · Automatic HTTPS · Brotli compression · cleanUrls' },
    ],
  },
  {
    id: 'frontend',
    label: 'Frontend Platform',
    sublabel: 'Vercel — React + Vite',
    icon: '▲',
    color: '#000000',
    bg: 'rgba(0,0,0,0.04)',
    border: 'rgba(0,0,0,0.15)',
    nodes: [
      { name: 'Vercel Hosting', tag: 'Deploy', icon: '▲', detail: 'Git-based CI/CD · Preview deployments · Edge Functions · SPA rewrites' },
      { name: 'React + Zustand', tag: 'State', icon: '⚛️', detail: 'Zustand auth store · React-query caching · Lazy page splits · React-Router v6' },
      { name: 'Framer Motion', tag: 'UI', icon: '✨', detail: 'AnimatePresence · Layout animations · Gesture handling · Spring physics' },
    ],
  },
  {
    id: 'backend',
    label: 'Backend API',
    sublabel: 'Render — FastAPI (Python)',
    icon: '🚀',
    color: '#00A36C',
    bg: 'rgba(0,163,108,0.07)',
    border: 'rgba(0,163,108,0.25)',
    nodes: [
      { name: 'FastAPI', tag: 'API', icon: '⚡', detail: 'Async Python · Pydantic v2 · Auto OpenAPI docs · Background tasks' },
      { name: 'SlowAPI Rate Limiter', tag: 'Security', icon: '🛡️', detail: '5 req/min on auth routes · 10 req/min on AI routes · IP-based tracking' },
      { name: 'Python JWT (jose)', tag: 'Auth', icon: '🔑', detail: 'HS256 signed tokens · 60-min expiry · Refresh via Supabase OAuth flow' },
    ],
  },
  {
    id: 'database',
    label: 'Database & Auth',
    sublabel: 'Supabase — PostgreSQL + RLS',
    icon: '🗄️',
    color: '#3ECF8E',
    bg: 'rgba(62,207,142,0.07)',
    border: 'rgba(62,207,142,0.25)',
    nodes: [
      { name: 'PostgreSQL 15', tag: 'DB', icon: '🐘', detail: 'OTPs table · Family members · Structured health records · JSONB columns' },
      { name: 'Row Level Security', tag: 'Privacy', icon: '🔒', detail: 'Per-user RLS policies · Users only see own data · Service-role bypass for backend' },
      { name: 'Supabase Auth', tag: 'OAuth', icon: '🔐', detail: 'Google OAuth 2.0 · Email/OTP via Brevo · JWT issuance · PKCE + implicit flow' },
    ],
  },
  {
    id: 'ai',
    label: 'AI / LLM Layer',
    sublabel: 'NVIDIA NIM — Gemma 3 27B',
    icon: '🤖',
    color: '#76B900',
    bg: 'rgba(118,185,0,0.07)',
    border: 'rgba(118,185,0,0.25)',
    nodes: [
      { name: 'NVIDIA NIM API', tag: 'Inference', icon: '🟢', detail: 'OpenAI-compatible endpoint · Streaming support · Low-latency GPU inference' },
      { name: 'Gemma 3 27B', tag: 'Model', icon: '🧠', detail: 'Medical report analysis · Symptom diagnosis · Drug interaction detection · Multilingual (7 Indian langs)' },
      { name: 'Brevo SMTP', tag: 'Email', icon: '📧', detail: 'OTP delivery · Transactional emails · Template rendering · Delivery tracking' },
    ],
  },
]

const SECURITY_ITEMS = [
  { icon: '🔑', label: 'JWT Auth', desc: 'HS256 signed tokens, 60-min expiry' },
  { icon: '🔒', label: 'RLS', desc: 'Row-level DB isolation per user' },
  { icon: '🔐', label: 'HTTPS', desc: 'TLS 1.3 enforced end-to-end' },
  { icon: '🛡️', label: 'CSP Headers', desc: 'Strict Content Security Policy' },
  { icon: '⏱️', label: 'Rate Limiting', desc: '5-10 req/min on sensitive routes' },
  { icon: '📋', label: 'DPDP Act 2023', desc: 'India data protection compliant' },
  { icon: '🔍', label: 'Input Sanitization', desc: 'XSS & injection prevention' },
  { icon: '🤖', label: 'reCAPTCHA v2', desc: 'Bot protection on auth flows' },
]

const STATS = [
  { value: '27B', label: 'AI Parameters', icon: '🧠' },
  { value: '2', label: 'Languages (Hindi & Eng)', icon: '🗣️' },
  { value: '15+', label: 'AI Features', icon: '⚡' },
  { value: '99%', label: 'Uptime SLA', icon: '🟢' },
  { value: '<50ms', label: 'DNS TTL', icon: '🌐' },
  { value: '0', label: 'Data Brokers', icon: '🔒' },
]

const FLOW_STEPS = [
  { step: '1', label: 'Request', desc: 'User hits mediscanai.co.in', icon: '👤' },
  { step: '2', label: 'DNS', desc: 'GoDaddy resolves → Vercel Edge IPs', icon: '🌐' },
  { step: '3', label: 'CDN', desc: 'Vercel serves React bundle via CDN', icon: '▲' },
  { step: '4', label: 'API Call', desc: 'React → FastAPI on Render (HTTPS + JWT)', icon: '🔐' },
  { step: '5', label: 'DB Query', desc: 'FastAPI → Supabase with RLS enforcement', icon: '🗄️' },
  { step: '6', label: 'AI Inference', desc: 'FastAPI → NVIDIA NIM → Gemma 3 27B', icon: '🤖' },
  { step: '7', label: 'Response', desc: 'Streamed AI response → User in <2s', icon: '✅' },
]

/* ── animations ─────────────────────────────────────────────── */
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
})

/* ── sub-components ─────────────────────────────────────────── */
function ArrowDown({ color = '#0066CC' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0', zIndex: 1 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
        <div style={{ width: 2, height: 20, background: `${color}55` }} />
        <div style={{
          width: 0, height: 0,
          borderLeft: '6px solid transparent',
          borderRight: '6px solid transparent',
          borderTop: `8px solid ${color}88`,
        }} />
      </div>
    </div>
  )
}

function NodeCard({ node, layerColor }) {
  const [hovered, setHovered] = useState(false)
  return (
    <motion.div
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      animate={{ y: hovered ? -3 : 0, boxShadow: hovered ? `0 8px 24px ${layerColor}22` : '0 2px 8px rgba(0,0,0,0.04)' }}
      transition={{ duration: 0.2 }}
      style={{
        background: '#fff',
        border: `1px solid ${hovered ? layerColor + '55' : 'rgba(0,0,0,0.08)'}`,
        borderRadius: 10,
        padding: '10px 14px',
        cursor: 'default',
        transition: 'border-color 0.2s',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: '1rem' }}>{node.icon}</span>
        <span style={{ fontFamily: 'var(--font-head)', fontSize: '0.82rem', fontWeight: 700, color: '#1A2B3C' }}>
          {node.name}
        </span>
        <span style={{
          marginLeft: 'auto', fontSize: '0.6rem', fontWeight: 700,
          letterSpacing: '1px', color: layerColor,
          background: `${layerColor}12`, padding: '2px 7px', borderRadius: 20,
        }}>
          {node.tag}
        </span>
      </div>
      <p style={{ fontSize: '0.72rem', color: '#6A7A8A', lineHeight: 1.5, margin: 0 }}>
        {node.detail}
      </p>
    </motion.div>
  )
}

function LayerCard({ layer, index }) {
  const [open, setOpen] = useState(true)
  return (
    <motion.div {...fadeUp(index * 0.07)}>
      <div
        style={{
          background: layer.bg,
          border: `1.5px solid ${layer.border}`,
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        {/* Layer header */}
        <button
          onClick={() => setOpen(o => !o)}
          style={{
            width: '100%', background: 'transparent', border: 'none',
            padding: '14px 18px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 12,
          }}
        >
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: layer.color, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '1.2rem', flexShrink: 0,
            boxShadow: `0 4px 12px ${layer.color}40`,
          }}>
            {layer.icon}
          </div>
          <div style={{ textAlign: 'left', flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: '0.95rem', fontWeight: 800, color: '#1A2B3C' }}>
              {layer.label}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#6A7A8A', marginTop: 2 }}>
              {layer.sublabel}
            </div>
          </div>
          <span style={{
            fontSize: '0.7rem', color: layer.color, transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s', display: 'block',
          }}>▼</span>
        </button>

        {/* Expandable nodes */}
        {open && (
          <div style={{
            padding: '0 14px 14px',
            display: 'grid',
            gridTemplateColumns: layer.nodes.length >= 3 ? 'repeat(3, 1fr)' : `repeat(${layer.nodes.length}, 1fr)`,
            gap: 8,
          }}
            className="arch-nodes-grid"
          >
            {layer.nodes.map(n => (
              <NodeCard key={n.name} node={n} layerColor={layer.color} />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

/* ── main page ──────────────────────────────────────────────── */
export default function Architecture() {
  const [activeTab, setActiveTab] = useState('diagram')

  return (
    <AppLayout>
      <style>{`
        @media (max-width: 768px) {
          .arch-nodes-grid { grid-template-columns: 1fr !important; }
          .arch-stats-grid { grid-template-columns: repeat(3, 1fr) !important; }
          .arch-flow-grid  { grid-template-columns: 1fr !important; }
          .arch-sec-grid   { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 480px) {
          .arch-stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .arch-sec-grid   { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <motion.div {...fadeUp(0)} style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(0,102,204,0.08)', border: '1px solid rgba(0,102,204,0.2)',
              borderRadius: 20, padding: '4px 12px', marginBottom: 10,
            }}>
              <span style={{ fontSize: '0.6rem', fontFamily: 'var(--font-mono)', color: '#0066CC', letterSpacing: '2px', fontWeight: 700 }}>
                HACKBHARAT 2025
              </span>
            </div>
            <h1 className="font-head" style={{ fontSize: '1.8rem', fontWeight: 900, color: '#1A2B3C', marginBottom: 6 }}>
              System Architecture
            </h1>
            <p style={{ color: '#5A6A7A', fontSize: '0.88rem', maxWidth: 520 }}>
              End-to-end infrastructure powering MediScan AI — from DNS to GPU inference, 
              built for scale, privacy, and India's digital health landscape.
            </p>
          </div>

          {/* HackBharat badge */}
          <div style={{
            background: 'linear-gradient(135deg, #FF6B00, #FF9A00)',
            borderRadius: 14, padding: '12px 18px', textAlign: 'center',
            boxShadow: '0 4px 16px rgba(255,107,0,0.3)',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: '0.6rem', fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.8)', letterSpacing: '2px' }}>
              SUBMISSION
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#fff', fontFamily: 'var(--font-head)' }}>
              HackBharat
            </div>
            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.85)' }}>2025 🇮🇳</div>
          </div>
        </div>
      </motion.div>

      {/* ── Stats bar ── */}
      <motion.div {...fadeUp(0.05)}>
        <div
          className="arch-stats-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: 10, marginBottom: 24,
          }}
        >
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              {...fadeUp(0.05 + i * 0.04)}
              style={{
                background: '#fff',
                border: '1px solid rgba(0,102,204,0.1)',
                borderRadius: 12, padding: '12px 10px',
                textAlign: 'center',
                boxShadow: '0 2px 8px rgba(26,43,60,0.04)',
              }}
            >
              <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.1rem', fontWeight: 900, color: '#0066CC' }}>
                {s.value}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#8FA0B0', marginTop: 2 }}>{s.label}</div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* ── Tab switcher ── */}
      <motion.div {...fadeUp(0.1)} style={{ marginBottom: 20 }}>
        <div className="tab-switch" style={{ display: 'inline-flex', background: '#FFFFFF', borderRadius: 10, padding: 4, gap: 2 }}>
          {[
            { id: 'diagram', label: '🏗️ Architecture Layers' },
            { id: 'flow', label: '🔄 Request Flow' },
            { id: 'security', label: '🔒 Security Model' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="tab-btn"
              style={{
                padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontFamily: 'var(--font-head)', fontSize: '0.8rem', fontWeight: 600,
                background: activeTab === tab.id ? '#fff' : 'transparent',
                color: activeTab === tab.id ? '#0066CC' : '#6A7A8A',
                boxShadow: activeTab === tab.id ? '0 2px 8px rgba(0,102,204,0.1)' : 'none',
                transition: 'all 0.2s', whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* ── DIAGRAM TAB ── */}
      {activeTab === 'diagram' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {LAYERS.map((layer, i) => (
            <div key={layer.id}>
              <LayerCard layer={layer} index={i} />
              {i < LAYERS.length - 1 && <ArrowDown color={LAYERS[i + 1].color} />}
            </div>
          ))}

          {/* Security bar at bottom */}
          <motion.div {...fadeUp(LAYERS.length * 0.07 + 0.1)}>
            <ArrowDown color="#D93025" />
            <div style={{
              background: 'linear-gradient(135deg, rgba(217,48,37,0.07), rgba(217,48,37,0.03))',
              border: '1.5px solid rgba(217,48,37,0.2)',
              borderRadius: 16, padding: '16px 18px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: '#D93025', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '1rem',
                  boxShadow: '0 4px 12px rgba(217,48,37,0.3)',
                }}>🛡️</div>
                <div>
                  <div style={{ fontFamily: 'var(--font-head)', fontSize: '0.95rem', fontWeight: 800, color: '#1A2B3C' }}>
                    Security & Compliance Layer
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#6A7A8A' }}>
                    Applied across every layer of the stack
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SECURITY_ITEMS.map(s => (
                  <div key={s.label} style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    background: '#fff', border: '1px solid rgba(217,48,37,0.15)',
                    borderRadius: 8, padding: '6px 12px',
                    fontSize: '0.78rem', fontWeight: 600, color: '#1A2B3C',
                    fontFamily: 'var(--font-head)',
                  }}>
                    <span>{s.icon}</span> {s.label}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* ── FLOW TAB ── */}
      {activeTab === 'flow' && (
        <motion.div {...fadeUp(0)}>
          <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
            <h2 className="font-head" style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1A2B3C', marginBottom: 4 }}>
              Request Lifecycle
            </h2>
            <p style={{ fontSize: '0.8rem', color: '#6A7A8A', marginBottom: 20 }}>
              Every user interaction follows this 7-step flow — from DNS resolution to AI response.
            </p>

            {/* Vertical stepper */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {FLOW_STEPS.map((step, i) => (
                <div key={step.step} style={{ display: 'flex', gap: 16, alignItems: 'stretch' }}>
                  {/* Line + circle */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 40, flexShrink: 0 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0066CC, #0088EE)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 900,
                      color: '#fff', flexShrink: 0,
                      boxShadow: '0 4px 12px rgba(0,102,204,0.25)',
                    }}>
                      {step.step}
                    </div>
                    {i < FLOW_STEPS.length - 1 && (
                      <div style={{ width: 2, flex: 1, minHeight: 24, background: 'rgba(0,102,204,0.15)', margin: '4px 0' }} />
                    )}
                  </div>

                  {/* Content */}
                  <motion.div
                    {...fadeUp(i * 0.06)}
                    style={{
                      flex: 1, paddingBottom: i < FLOW_STEPS.length - 1 ? 16 : 0,
                    }}
                  >
                    <div style={{
                      background: '#fff', border: '1px solid rgba(0,102,204,0.1)',
                      borderRadius: 12, padding: '12px 16px',
                      display: 'flex', alignItems: 'center', gap: 12,
                    }}>
                      <span style={{ fontSize: '1.4rem' }}>{step.icon}</span>
                      <div>
                        <div style={{ fontFamily: 'var(--font-head)', fontSize: '0.88rem', fontWeight: 700, color: '#1A2B3C' }}>
                          {step.label}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#6A7A8A', marginTop: 2 }}>
                          {step.desc}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>

          {/* Tech stack summary */}
          <div className="glass" style={{ padding: 20 }}>
            <h3 className="font-head" style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1A2B3C', marginBottom: 14 }}>
              Full Tech Stack
            </h3>
            <div className="arch-flow-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
              {[
                { cat: 'Frontend', items: ['React 19', 'Vite 6', 'Zustand', 'Framer Motion', 'React Router v6', 'Lucide Icons'] },
                { cat: 'Backend', items: ['FastAPI', 'Python 3.11', 'python-jose', 'httpx', 'SlowAPI', 'Pydantic v2'] },
                { cat: 'Infrastructure', items: ['Vercel (Frontend)', 'Render (Backend)', 'GoDaddy DNS', 'Supabase Cloud'] },
                { cat: 'AI / ML', items: ['NVIDIA NIM API', 'Gemma 3 27B', 'OpenAI-compatible', 'Streaming inference'] },
              ].map(group => (
                <div key={group.cat} style={{
                  background: 'rgba(0,102,204,0.03)', border: '1px solid rgba(0,102,204,0.1)',
                  borderRadius: 10, padding: '12px 14px',
                }}>
                  <div style={{ fontSize: '0.65rem', letterSpacing: '1.5px', color: '#0066CC', fontFamily: 'var(--font-mono)', fontWeight: 700, marginBottom: 8 }}>
                    {group.cat.toUpperCase()}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {group.items.map(item => (
                      <span key={item} style={{
                        fontSize: '0.72rem', color: '#1A2B3C', fontWeight: 600,
                        background: '#fff', border: '1px solid rgba(0,102,204,0.12)',
                        borderRadius: 6, padding: '3px 8px',
                      }}>
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── SECURITY TAB ── */}
      {activeTab === 'security' && (
        <motion.div {...fadeUp(0)}>
          {/* Security headline */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(217,48,37,0.06), rgba(217,48,37,0.02))',
            border: '1.5px solid rgba(217,48,37,0.2)',
            borderRadius: 16, padding: '20px 22px', marginBottom: 20,
            display: 'flex', alignItems: 'center', gap: 16,
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14, background: '#D93025',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.5rem', flexShrink: 0,
              boxShadow: '0 4px 16px rgba(217,48,37,0.3)',
            }}>🛡️</div>
            <div>
              <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.1rem', fontWeight: 900, color: '#1A2B3C' }}>
                Defence-in-Depth Security
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6A7A8A', marginTop: 4 }}>
                8 independent security layers protecting every request, at every layer of the stack.
              </div>
            </div>
          </div>

          {/* Security cards */}
          <div className="arch-sec-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
            {[
              { icon: '🔑', title: 'JWT Authentication', color: '#0066CC', points: ['HS256 signed tokens', '60-minute expiry', 'Bearer token scheme', 'Google OAuth + OTP flows'] },
              { icon: '🔒', title: 'Row Level Security', color: '#3ECF8E', points: ['PostgreSQL native RLS', 'Per-user data isolation', 'Service-role bypass for backend', 'Zero cross-user data leak'] },
              { icon: '🔐', title: 'HTTPS / TLS', color: '#7B5EA7', points: ['TLS 1.3 enforced', 'HSTS with preload', 'Vercel auto-cert', 'Render TLS termination'] },
              { icon: '🛡️', title: 'Content Security Policy', color: '#FF6B00', points: ['Strict CSP headers', 'No inline scripts (nonce-free)', 'Approved domains only', 'frame-ancestors: none'] },
              { icon: '⏱️', title: 'Rate Limiting', color: '#D93025', points: ['5 req/min on auth', '10 req/min on AI', 'IP-based tracking', 'SlowAPI + HTTP 429'] },
              { icon: '📋', title: 'DPDP Act 2023', color: '#1B8A4A', points: ['Indian data protection law', 'No third-party data sale', 'Consent-first design', 'Audit-ready architecture'] },
              { icon: '🧹', title: 'Input Sanitization', color: '#6B7280', points: ['XSS prevention', 'SQL injection safe (ORM)', 'Pydantic v2 validation', 'Client-side sanitization'] },
              { icon: '🤖', title: 'reCAPTCHA v2', color: '#4285F4', points: ['On all auth endpoints', 'Google verified token', 'Server-side verification', 'Brute-force prevention'] },
            ].map((item, i) => (
              <motion.div key={item.title} {...fadeUp(i * 0.05)}>
                <div style={{
                  background: '#fff', border: `1px solid ${item.color}25`,
                  borderRadius: 12, padding: '14px', height: '100%',
                  borderTop: `3px solid ${item.color}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                    <span style={{ fontFamily: 'var(--font-head)', fontSize: '0.8rem', fontWeight: 800, color: '#1A2B3C' }}>
                      {item.title}
                    </span>
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {item.points.map(p => (
                      <li key={p} style={{ display: 'flex', gap: 6, fontSize: '0.72rem', color: '#5A6A7A', alignItems: 'flex-start' }}>
                        <span style={{ color: item.color, fontWeight: 700, flexShrink: 0 }}>·</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Compliance notice */}
          <div style={{
            background: 'rgba(27,138,74,0.06)', border: '1px solid rgba(27,138,74,0.2)',
            borderRadius: 12, padding: '14px 18px',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <span style={{ fontSize: '1.4rem', flexShrink: 0 }}>🇮🇳</span>
            <div>
              <div style={{ fontFamily: 'var(--font-head)', fontSize: '0.85rem', fontWeight: 700, color: '#1A2B3C', marginBottom: 2 }}>
                Digital Personal Data Protection (DPDP) Act, 2023 — Compliant Architecture
              </div>
              <div style={{ fontSize: '0.75rem', color: '#5A6A7A' }}>
                MediScan AI stores no health data on third-party servers without consent. 
                All health queries are processed transiently — no training data collected. 
                Users can delete all their data instantly from the Account page.
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Footer note ── */}
      <motion.div {...fadeUp(0.3)} style={{ marginTop: 24 }}>
        <div style={{
          background: 'rgba(0,102,204,0.04)', border: '1px solid rgba(0,102,204,0.12)',
          borderRadius: 12, padding: '12px 18px',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: '1rem' }}>🏆</span>
          <span style={{ fontSize: '0.78rem', color: '#5A6A7A' }}>
            <strong style={{ color: '#0066CC' }}>MediScan AI</strong> — Built for HackBharat 2025. 
            Democratising AI-powered healthcare for 1.4 billion Indians in Hindi and English.
            {' '}
            <strong>Stack:</strong> React · FastAPI · Supabase · Groq (openai/gpt-oss-120b) · Vercel · Render
          </span>
        </div>
      </motion.div>
    </AppLayout>
  )
}
