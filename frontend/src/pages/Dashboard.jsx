import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import AppLayout from '../components/ui/AppLayout'
import HealthRing from '../components/features/HealthRing'
import NewsCard from '../components/features/NewsCard'
import { Suspense, lazy, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import {
  FileText, MessageCircle, Pill, AlertTriangle, TrendingUp,
  Brain, Activity, Zap, Star, Users, Syringe, Apple,
  ChevronRight, ArrowUp, ArrowDown, Minus, Bell, Clock,
} from 'lucide-react'

const HealthRadar3D = lazy(() => import('../components/3d/HealthRadar3D'))

const QUICK_ACTIONS = [
  { title: 'Analyze Report',    icon: FileText,      path: '/report',       color: '#00D4AA', desc: 'Upload PDF / image' },
  { title: 'Check Symptoms',    icon: MessageCircle, path: '/symptoms',     color: '#00B4D8', desc: 'Chat with AI doctor' },
  { title: 'Drug Interactions', icon: AlertTriangle, path: '/interactions', color: '#FFB74D', desc: 'Multi-drug checker' },
  { title: 'Emergency',         icon: Zap,           path: '/emergency',    color: '#FF3B4E', desc: 'First aid & triage' },
]

const RECENT_METRICS = []

const ALERTS = []

const DIM_LABELS = ['Cardio', 'Metabolic', 'Renal', 'Hepatic', 'Immunity', 'Hormonal', 'Mental', 'Nutrition']

const NEWS_ITEMS = []

const FAMILY_MEMBERS = [
  { name: 'You', emoji: '👤', score: 70, status: 'normal' },
]

function TrendIcon({ trend }) {
  if (trend === 'up') return <ArrowUp size={12} style={{ color: '#FF3B4E' }} />
  if (trend === 'down') return <ArrowDown size={12} style={{ color: '#FF3B4E' }} />
  return <Minus size={12} style={{ color: '#00E676' }} />
}

function StatusDot({ status }) {
  const colors = { critical: '#FF3B4E', high: '#FFB74D', normal: '#00E676' }
  return (
    <div style={{
      width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
      background: colors[status] || colors.normal,
      boxShadow: `0 0 6px ${colors[status] || colors.normal}`,
    }} />
  )
}

export default function Dashboard() {
  const { user } = useAuthStore()
  const [activeFamily, setActiveFamily] = useState(0)

  // Load health fingerprint dynamically from localStorage
  const storedFingerprintStr = user?.email ? localStorage.getItem(`mediscan_fingerprint_${user.email}`) : localStorage.getItem('mediscan_fingerprint')
  const fingerprint = storedFingerprintStr ? JSON.parse(storedFingerprintStr) : null

  const healthDims = fingerprint?.health_dimensions
    ? Object.values(fingerprint.health_dimensions).map(v => Math.round(v))
    : [70, 70, 70, 70, 70, 70, 70, 70]

  const healthScore = Math.round(healthDims.reduce((a, b) => a + b, 0) / healthDims.length)

  return (
    <AppLayout>
      <div>
        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 className="font-head" style={{ fontSize: '1.9rem', marginBottom: 4, fontWeight: 700 }}>
                Health Dashboard <span style={{ fontSize: '1.4rem' }}>⚕️</span>
              </h1>
              <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                Your personalized AI health command center • Last updated: Today, 06:30 AM
              </p>
            </div>
            {/* Family quick-switcher */}
            <div style={{ display: 'flex', gap: 8 }}>
              {FAMILY_MEMBERS.map((m, i) => (
                <button key={i} onClick={() => setActiveFamily(i)} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px', borderRadius: 20,
                  background: activeFamily === i ? 'rgba(0,212,170,0.15)' : 'rgba(0,102,204,0.04)',
                  border: `1px solid ${activeFamily === i ? 'rgba(0,212,170,0.4)' : 'var(--glass-border)'}`,
                  cursor: 'pointer', transition: 'all 0.2s',
                  color: activeFamily === i ? 'var(--teal)' : 'var(--gray)',
                  fontSize: '0.8rem', fontFamily: 'var(--font-head)', fontWeight: 600,
                }}>
                  <span>{m.emoji}</span> {m.name}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Alerts Banner */}
        {ALERTS.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            style={{ marginBottom: 20, display: 'grid', gap: 8 }}>
            {ALERTS.slice(0, 2).map((alert, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 16px', borderRadius: 10,
                background: alert.level === 'critical' ? 'rgba(255,59,78,0.1)' : 'rgba(255,183,77,0.1)',
                border: `1px solid ${alert.level === 'critical' ? 'rgba(255,59,78,0.3)' : 'rgba(255,183,77,0.3)'}`,
              }}>
                <Bell size={14} style={{ color: alert.level === 'critical' ? '#FF3B4E' : '#FFB74D', flexShrink: 0 }} />
                <span style={{ fontSize: '0.82rem', color: alert.level === 'critical' ? '#FF3B4E' : '#FFB74D' }}>
                  {alert.icon} {alert.text}
                </span>
              </div>
            ))}
          </motion.div>
        )}

        {/* Top Row: Health Score + Quick Actions */}
        <div className="dashboard-top-grid" style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20, marginBottom: 20 }}>

          {/* Health Score / Fingerprint */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="glass" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <span className="section-label">HEALTH FINGERPRINT</span>
              <Link to="/fingerprint" style={{ color: 'var(--teal)', fontSize: '0.75rem', textDecoration: 'none' }}>
                Full view →
              </Link>
            </div>

            {/* Ring */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <HealthRing score={healthScore} size={130} strokeWidth={10} />
            </div>

             {/* 3D Radar tiny */}
            <Suspense fallback={<div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--teal)', fontSize: '0.75rem' }}>Loading radar...</div>}>
              <HealthRadar3D values={healthDims} />
            </Suspense>

            {/* Dimension grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 8px', marginTop: 10 }}>
              {DIM_LABELS.map((d, i) => (
                <div key={d} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0' }}>
                  <span className="text-muted" style={{ fontSize: '0.68rem' }}>{d}</span>
                  <span className="font-mono" style={{
                    fontSize: '0.68rem',
                    color: healthDims[i] >= 70 ? 'var(--teal)' : healthDims[i] >= 50 ? '#FFB74D' : '#FF3B4E',
                  }}>
                    {healthDims[i]}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right column: Quick actions + Recent metrics */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Quick Actions */}
            <div className="quick-actions-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              {QUICK_ACTIONS.map((action, i) => {
                const Icon = action.icon
                return (
                  <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                    <Link to={action.path} style={{ textDecoration: 'none' }}>
                      <div className="glass glass-hover card-hover-lift" style={{ padding: 18, textAlign: 'center' }}>
                        <div className="accent-top" style={{ background: `linear-gradient(90deg, ${action.color}, transparent)` }} />
                        <div style={{
                          width: 44, height: 44, borderRadius: 12, margin: '0 auto 12px',
                          background: `${action.color}18`, border: `1px solid ${action.color}38`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Icon size={20} style={{ color: action.color }} />
                        </div>
                        <div style={{ fontFamily: 'var(--font-head)', fontSize: '0.78rem', fontWeight: 700, marginBottom: 3 }}>{action.title}</div>
                        <div className="text-muted" style={{ fontSize: '0.68rem' }}>{action.desc}</div>
                      </div>
                    </Link>
                  </motion.div>
                )
              })}
            </div>

            {/* Recent Lab Values */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
              className="glass" style={{ padding: 20, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span className="section-label">LATEST LAB VALUES</span>
                <Link to="/report" style={{ color: 'var(--teal)', fontSize: '0.75rem', textDecoration: 'none' }}>
                  + Upload new →
                </Link>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['Parameter', 'Value', 'Reference', 'Status'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '0 10px 8px', fontSize: '0.62rem', fontFamily: 'var(--font-mono)', color: 'var(--gray)', letterSpacing: '1px', fontWeight: 400 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {RECENT_METRICS.length > 0 ? (
                    RECENT_METRICS.map((m, i) => (
                      <tr key={i} style={{ borderTop: '1px solid rgba(0,102,204,0.06)' }}>
                        <td style={{ padding: '9px 10px', fontSize: '0.83rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <StatusDot status={m.status} />
                          {m.name}
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span className="font-mono" style={{
                              fontSize: '0.88rem', fontWeight: 700,
                              color: m.status === 'critical' ? '#FF3B4E' : m.status === 'high' ? '#FFB74D' : '#00E676',
                            }}>
                              {m.value} {m.unit}
                            </span>
                            <TrendIcon trend={m.trend} />
                          </div>
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <span className="font-mono text-muted" style={{ fontSize: '0.72rem' }}>{m.normal}</span>
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <span className={`badge badge-${m.status === 'normal' ? 'normal' : m.status === 'critical' ? 'critical' : 'high'}`}
                            style={{ textTransform: 'capitalize', fontSize: '0.62rem' }}>
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ padding: '30px 10px', textAlign: 'center', color: 'var(--gray)', fontSize: '0.8rem' }}>
                        No lab values uploaded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </motion.div>
          </div>
        </div>

        {/* Bottom Row: All Features + News */}
        <div className="dashboard-bottom-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>

          {/* All Features Grid */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
            className="glass" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="font-head" style={{ fontSize: '1rem' }}>All Features</h2>
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>15 AI-powered tools</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
              {[
                { icon: FileText,      label: 'Report Analyzer',    path: '/report',         color: '#00D4AA' },
                { icon: MessageCircle, label: 'Symptom Checker',    path: '/symptoms',       color: '#00B4D8' },
                { icon: Pill,          label: 'Medicines',          path: '/medicines',      color: '#7B61FF' },
                { icon: AlertTriangle, label: 'Drug Interactions',  path: '/interactions',   color: '#FFB74D' },
                { icon: TrendingUp,    label: 'Health Trends',      path: '/trends',         color: '#00E676' },
                { icon: Brain,         label: 'Mental Health',      path: '/mental',         color: '#FF6B9D' },
                { icon: Apple,         label: 'Nutrition',          path: '/nutrition',      color: '#FFB74D' },
                { icon: Syringe,       label: 'Vaccination',        path: '/vaccines',       color: '#00B4D8' },
                { icon: Users,         label: 'Family Vault',       path: '/family',         color: '#00E676' },
                { icon: Star,          label: 'Health Fingerprint', path: '/fingerprint',    color: '#FFB74D' },
                { icon: Activity,      label: 'Second Opinion',     path: '/second-opinion', color: '#7B61FF' },
                { icon: Zap,           label: '🚨 Emergency',       path: '/emergency',      color: '#FF3B4E' },
              ].map((f, i) => {
                const Icon = f.icon
                return (
                  <Link key={i} to={f.path} style={{ textDecoration: 'none' }}>
                    <div style={{
                      padding: '11px 14px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 9,
                      border: '1px solid transparent', cursor: 'pointer', transition: 'all 0.2s',
                    }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = `${f.color}40`; e.currentTarget.style.background = `${f.color}08` }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'transparent' }}
                    >
                      <Icon size={16} style={{ color: f.color, flexShrink: 0 }} />
                      <span style={{ fontSize: '0.82rem', color: 'var(--white)' }}>{f.label}</span>
                      <ChevronRight size={12} style={{ color: 'var(--gray)', marginLeft: 'auto' }} />
                    </div>
                  </Link>
                )
              })}
            </div>
          </motion.div>

          {/* News Feed + Risk Overview */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 10-Year Risk Mini */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="glass" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span className="section-label">10-YEAR RISK</span>
                <Link to="/fingerprint" style={{ color: 'var(--teal)', fontSize: '0.72rem', textDecoration: 'none' }}>Detail →</Link>
              </div>
              {[
                { label: 'Heart Attack', risk: fingerprint?.heart_attack_risk_10yr || 0, color: '#FF3B4E' },
                { label: 'Diabetes',     risk: fingerprint?.diabetes_risk_10yr || 0, color: '#FFB74D' },
                { label: 'Stroke',       risk: fingerprint?.stroke_risk_10yr || 0,  color: '#FF8C00' },
                { label: 'CKD',          risk: fingerprint?.ckd_risk_10yr || 0,  color: '#7B61FF' },
              ].map(({ label, risk, color }) => (
                <div key={label} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--gray)' }}>{label}</span>
                    <span className="font-mono" style={{ fontSize: '0.78rem', color }}>{risk}%</span>
                  </div>
                  <div className="prob-bar">
                    <motion.div className="prob-bar-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(risk * 2.5, 100)}%` }}
                      transition={{ delay: 0.5, duration: 0.8 }}
                      style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
                    />
                  </div>
                </div>
              ))}
            </motion.div>

            {/* News Feed */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
              className="glass" style={{ padding: 20, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span className="section-label">HEALTH NEWS</span>
                <span className="text-muted" style={{ fontSize: '0.68rem' }}>Personalized</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {NEWS_ITEMS.length > 0 ? (
                  NEWS_ITEMS.map((article, i) => (
                    <NewsCard key={i} article={article} index={i} />
                  ))
                ) : (
                  <p className="text-muted" style={{ fontSize: '0.75rem', textAlign: 'center', padding: '20px 0' }}>
                    Personalized health news will appear here.
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
