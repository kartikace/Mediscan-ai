import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import HealthRing from '../components/features/HealthRing'
import { Suspense, lazy } from 'react'
import { calculateRiskScore } from '../lib/api'
import { Loader, Star, Award, TrendingUp, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'

const HealthRadar3D = lazy(() => import('../components/3d/HealthRadar3D'))
const HumanBody3D = lazy(() => import('../components/3d/HumanBody3D'))

const DIMENSIONS = ['Cardiovascular', 'Metabolic', 'Renal', 'Hepatic', 'Immunity', 'Hormonal', 'Mental', 'Nutritional']
const DIM_ICONS = ['❤️', '🔬', '🫘', '🫁', '🛡️', '⚗️', '🧠', '🥗']

const BADGES = [
  { id: 'heart', label: 'Heart Hero', icon: '❤️', condition: (dims) => dims[0] >= 80, desc: 'Cardiovascular health excellent' },
  { id: 'kidney', label: 'Kidney Guard', icon: '🫘', condition: (dims) => dims[2] >= 80, desc: 'Renal function optimal' },
  { id: 'balanced', label: 'Balanced Life', icon: '⚖️', condition: (dims) => Math.min(...dims) >= 60, desc: 'No dimension below 60' },
  { id: 'mental', label: 'Mind Master', icon: '🧠', condition: (dims) => dims[6] >= 80, desc: 'Mental wellness score high' },
  { id: 'top', label: 'Health Champion', icon: '🏆', condition: (dims, score) => score >= 85, desc: 'Overall score 85+' },
]

const IMPROVEMENT_TIPS = {
  'Cardiovascular': ['30 min cardio daily (walk/swim/cycle)', 'Reduce sodium intake below 2g/day', 'Check BP weekly', 'Quit smoking if applicable'],
  'Metabolic': ['Track fasting blood sugar monthly', 'Low-GI diet: brown rice, oats', 'HbA1c check every 3 months', 'Walk 10 min after each meal'],
  'Renal': ['Stay hydrated — 2.5-3L water/day', 'Reduce protein if creatinine high', 'Limit NSAIDs (avoid Ibuprofen)', 'Annual kidney function test'],
  'Hepatic': ['Avoid alcohol completely', 'Hepatitis B vaccination if not done', 'Limit fatty/fried foods', 'Annual LFT check'],
  'Immunity': ['7-8 hours quality sleep', 'Vitamin C, D, Zinc daily', 'Manage stress (yoga, meditation)', 'Keep vaccinations up to date'],
  'Hormonal': ['Thyroid check annually after 35', 'Maintain healthy weight (BMI 18-24)', 'Stress management essential', 'Regular hormone panel if symptomatic'],
  'Mental': ['Practice mindfulness 10 min/day', 'Social connections — talk to loved ones', 'Limit social media/screen time', 'Seek therapy if needed (iCall: 9152987821)'],
  'Nutritional': ['Eat 5 servings fruits/vegetables daily', 'Include iron, B12, calcium sources', 'Annual comprehensive blood panel', 'Reduce processed food to < 20% of diet'],
}

export default function HealthFingerprint() {
  const { user } = useAuthStore()
  const [form, setForm] = useState({
    age: '', gender: 'male', systolic_bp: '', diastolic_bp: '',
    total_cholesterol: '', hdl_cholesterol: '', hba1c: '', bmi: '',
    smoker: false, diabetic: false,
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [activeDim, setActiveDim] = useState(null)

  const calculate = async () => {
    setLoading(true)
    try {
      const data = await calculateRiskScore(form)
      setResult(data)
      if (user?.email) {
        localStorage.setItem(`mediscan_fingerprint_${user.email}`, JSON.stringify(data))
      } else {
        localStorage.setItem('mediscan_fingerprint', JSON.stringify(data))
      }
      toast.success('Health fingerprint generated!')
    } catch {
      toast.error('Risk calculation failed. Please check your data and try again.')
    } finally {
      setLoading(false)
    }
  }

  const dims = result?.health_dimensions ? Object.values(result.health_dimensions).map(v => Math.round(v)) : [0, 0, 0, 0, 0, 0, 0, 0]
  const score = result?.overall_health_score || 0
  const earnedBadges = BADGES.filter(b => b.condition(dims, score))

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Health Fingerprint</span>
          </h1>
          <p className="text-muted">8-dimension health radar • 10-year predictive risk • Gamified health score</p>
        </div>

        <div className="fingerprint-top-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

          {/* Input Form */}
          <div className="glass" style={{ padding: 24 }}>
            <h2 className="font-head" style={{ marginBottom: 20, fontSize: '1rem' }}>Enter Your Health Data</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              {[
                ['Age (years)', 'age', 'number'],
                ['BMI', 'bmi', 'number'],
                ['Systolic BP', 'systolic_bp', 'number'],
                ['Diastolic BP', 'diastolic_bp', 'number'],
                ['Total Cholesterol (mg/dL)', 'total_cholesterol', 'number'],
                ['HDL Cholesterol (mg/dL)', 'hdl_cholesterol', 'number'],
                ['HbA1c (%)', 'hba1c', 'number'],
              ].map(([label, key, type]) => (
                <div key={key}>
                  <label className="text-muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 4 }}>{label}</label>
                  <input type={type} className="input-glass" value={form[key]}
                    onChange={e => setForm(p => ({ ...p, [key]: Number(e.target.value) }))}
                    step="0.1" min={0} />
                </div>
              ))}
              <div>
                <label className="text-muted" style={{ fontSize: '0.68rem', display: 'block', marginBottom: 4 }}>Gender</label>
                <select className="input-glass" value={form.gender} onChange={e => setForm(p => ({ ...p, gender: e.target.value }))}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
              {[['smoker', '🚬 Smoker'], ['diabetic', '💉 Diabetic']].map(([key, label]) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.checked }))}
                    style={{ accentColor: 'var(--teal)', width: 16, height: 16 }} />
                  <span style={{ fontSize: '0.85rem' }}>{label}</span>
                </label>
              ))}
            </div>
            <button className="btn-primary" onClick={calculate} disabled={loading}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {loading
                ? <><Loader size={16} className="spin-fast" /> Calculating...</>
                : <><Star size={16} /> Generate Fingerprint</>}
            </button>
          </div>

          {/* Score + Radar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
                <HealthRing score={score} size={120} strokeWidth={12} />
                <div>
                  <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: 4 }}>Overall Health Score</p>
                  <div className={`font-head ${score >= 80 ? 'score-excellent' : score >= 60 ? 'score-good' : score >= 40 ? 'score-moderate' : 'score-low'}`}
                    style={{ fontSize: '1.1rem', marginBottom: 6 }}>
                    {score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : score > 0 ? 'Poor' : 'Awaiting Data'}
                  </div>
                  <p className="text-muted" style={{ fontSize: '0.78rem' }}>
                    {score >= 80 ? 'Keep up the great work!' : score >= 60 ? 'Some areas need attention' : score > 0 ? 'Multiple areas need improvement' : 'Enter your data to generate your health fingerprint.'}
                  </p>
                </div>
              </div>
              <Suspense fallback={<div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--teal)' }}>Loading...</div>}>
                <HealthRadar3D values={dims} />
              </Suspense>
            </div>

            {/* Badges */}
            {earnedBadges.length > 0 && (
              <div className="glass" style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Award size={16} style={{ color: '#FFB74D' }} />
                  <span className="font-head" style={{ fontSize: '0.88rem', color: '#FFB74D' }}>Earned Badges</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {earnedBadges.map(b => (
                    <motion.div key={b.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}
                      title={b.desc}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 20, background: 'rgba(255,183,77,0.12)', border: '1px solid rgba(255,183,77,0.3)' }}>
                      <span style={{ fontSize: '1rem' }}>{b.icon}</span>
                      <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-head)', color: '#FFB74D' }}>{b.label}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* 3D Body Scan Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3 }}
          style={{ marginTop: 24 }}
        >
          <div className="glass" style={{ padding: 24, position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h2 className="font-head" style={{ fontSize: '1.2rem', marginBottom: 4 }}>
                  <span className="gradient-text">Interactive AI Body Scan</span>
                </h2>
                <p className="text-muted" style={{ fontSize: '0.85rem' }}>
                  Visualize your health dimensions on a 3D anatomical model. Click organs for insights.
                </p>
              </div>
              <div className="badge badge-normal" style={{ fontSize: '0.7rem' }}>BETA v2.0</div>
            </div>
            
            <Suspense fallback={<div style={{ height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--teal)' }}>Initializing 3D Environment...</div>}>
              <HumanBody3D />
            </Suspense>
          </div>
        </motion.div>

        {/* Dimension Breakdown + Risk */}
        <div className="fingerprint-bottom-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>

          {/* Dimensions */}
          <div className="glass" style={{ padding: 24 }}>
            <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 16 }}>8-Dimension Breakdown</h3>
            <div style={{ display: 'grid', gap: 8 }}>
              {DIMENSIONS.map((d, i) => {
                const val = dims[i]
                const color = val >= 70 ? '#00E676' : val >= 50 ? '#FFB74D' : '#FF3B4E'
                return (
                  <div key={d}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, cursor: 'pointer' }}
                      onClick={() => setActiveDim(activeDim === d ? null : d)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '0.9rem' }}>{DIM_ICONS[i]}</span>
                        <span style={{ fontSize: '0.83rem' }}>{d}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="font-mono" style={{ fontSize: '0.82rem', color }}>{val}</span>
                        <ChevronRight size={12} style={{ color: 'var(--gray)', transition: 'transform 0.2s', transform: activeDim === d ? 'rotate(90deg)' : 'none' }} />
                      </div>
                    </div>
                    <div className="prob-bar">
                      <motion.div className="prob-bar-fill" initial={{ width: 0 }} animate={{ width: `${val}%` }}
                        transition={{ delay: i * 0.06, duration: 0.8 }} style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
                    </div>
                    <AnimatePresence>
                      {activeDim === d && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                          <div style={{ marginTop: 8, padding: '10px 12px', background: `${color}08`, borderRadius: 8, borderLeft: `2px solid ${color}` }}>
                            <p className="text-muted" style={{ fontSize: '0.68rem', marginBottom: 4 }}>IMPROVEMENT TIPS</p>
                            {(IMPROVEMENT_TIPS[d] || []).map((tip, j) => (
                              <p key={j} style={{ fontSize: '0.78rem', color: 'var(--gray-light)', marginBottom: 3 }}>• {tip}</p>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 10-Year Risk */}
          <div className="glass" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <TrendingUp size={16} style={{ color: 'var(--teal)' }} />
              <h3 className="font-head" style={{ fontSize: '0.95rem' }}>10-Year Predictive Risk</h3>
            </div>
            {[
              ['Heart Attack', result?.heart_attack_risk_10yr || 0, '#FF3B4E', 'Framingham Score'],
              ['Stroke', result?.stroke_risk_10yr || 0, '#FF8C00', 'AHA/ACC Model'],
              ['Type 2 Diabetes', result?.diabetes_risk_10yr || 0, '#FFB74D', 'Diabetes Risk Score'],
              ['Chronic Kidney Disease', result?.ckd_risk_10yr || 0, '#7B61FF', 'CKD-EPI Model'],
            ].map(([label, val, color, method]) => (
              <div key={label} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <div>
                    <span style={{ fontSize: '0.85rem' }}>{label}</span>
                    <span className="text-muted" style={{ fontSize: '0.65rem', marginLeft: 8 }}>{method}</span>
                  </div>
                  <span className="font-mono" style={{ color, fontSize: '0.9rem', fontWeight: 700 }}>{val}%</span>
                </div>
                <div className="prob-bar-thick">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(val * 2, 100)}%` }}
                    transition={{ delay: 0.5, duration: 0.9 }}
                    style={{ height: '100%', borderRadius: 5, background: `linear-gradient(90deg, ${color}, ${color}77)` }} />
                </div>
                <p className="text-muted" style={{ fontSize: '0.68rem', marginTop: 3 }}>
                  {val <= 10 ? '✅ Low risk' : val <= 20 ? '⚠️ Moderate — take precautions' : '🔴 High risk — consult doctor'}
                </p>
              </div>
            ))}

            {result?.risk_level && (
              <div style={{ marginTop: 8, padding: '12px 16px', borderRadius: 10, background: 'rgba(255,59,78,0.08)', border: '1px solid rgba(255,59,78,0.2)' }}>
                <p style={{ fontSize: '0.82rem', color: '#FFB74D' }}>
                  Overall Risk Classification: <strong style={{ textTransform: 'capitalize' }}>{result.risk_level.replace(/_/g, ' ')}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
