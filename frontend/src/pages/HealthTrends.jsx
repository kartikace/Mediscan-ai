import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { analyzeTrend } from '../lib/api'
import { TrendingUp, TrendingDown, Minus, Plus, X, Loader, AlertTriangle } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Area, AreaChart, Legend,
} from 'recharts'
import toast from 'react-hot-toast'

const DEMO_TRENDS = {
  'Hemoglobin': { unit: 'g/dL', normal_min: 12.0, normal_max: 16.0, color: '#FF3B4E', data: [], trend: 'stable', alert: '' },
  'Blood Sugar': { unit: 'mg/dL', normal_min: 70, normal_max: 100, color: '#FFB74D', data: [], trend: 'stable', alert: '' },
  'Creatinine': { unit: 'mg/dL', normal_min: 0.6, normal_max: 1.2, color: '#7B61FF', data: [], trend: 'stable', alert: '' },
  'Cholesterol': { unit: 'mg/dL', normal_min: 0, normal_max: 200, color: '#FF8C00', data: [], trend: 'stable', alert: '' },
  'Blood Pressure': { unit: 'mmHg (systolic)', normal_min: 90, normal_max: 120, color: '#FF6B9D', data: [], trend: 'stable', alert: '' },
  'TSH': { unit: 'mIU/L', normal_min: 0.4, normal_max: 4.0, color: '#00B4D8', data: [], trend: 'stable', alert: '' },
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.[0]) return null
  const d = payload[0]
  return (
    <div style={{ background: 'rgba(8,18,34,0.96)', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 10, padding: '10px 14px' }}>
      <p className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--teal)', marginBottom: 4 }}>{label}</p>
      <p style={{ fontSize: '0.9rem', fontWeight: 700, color: d.color || 'var(--white)' }}>{d.value} {d.payload?.unit}</p>
      {d.payload?.predicted && <p style={{ fontSize: '0.68rem', color: '#FFB74D' }}>⚡ Predicted</p>}
    </div>
  )
}

export default function HealthTrends() {
  const [selected, setSelected] = useState('Blood Sugar')
  const [customValues, setCustomValues] = useState([])
  const [customInput, setCustomInput] = useState('')
  const [customDate, setCustomDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiResult, setApiResult] = useState(null)

  const trend = DEMO_TRENDS[selected]
  const displayData = customValues.length > 0
    ? customValues.map(v => ({ date: v.date, value: v.value }))
    : trend.data

  const lastActual = displayData.filter(d => !d.predicted).slice(-1)[0]
  const prevActual = displayData.filter(d => !d.predicted).slice(-2)[0]
  const delta = lastActual && prevActual ? (lastActual.value - prevActual.value).toFixed(1) : 0
  const isRising = Number(delta) > 0
  const isNormal = lastActual && lastActual.value >= trend.normal_min && lastActual.value <= trend.normal_max

  const addCustomValue = () => {
    if (!customInput || !customDate) return
    setCustomValues(prev => [...prev, { date: customDate, value: Number(customInput) }])
    setCustomInput('')
    setCustomDate('')
  }

  const analyzeWithAI = async () => {
    setLoading(true)
    try {
      const data = await analyzeTrend(selected, displayData.filter(d => !d.predicted).map(d => d.value), trend.unit)
      setApiResult(data)
    } catch {
      toast.error('AI Trend Analysis failed. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Health Trends</span>
          </h1>
          <p className="text-muted">Track parameters over time • AI predicts future values • Early warning alerts</p>
        </div>

        {/* Parameter selector */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {Object.keys(DEMO_TRENDS).map(param => (
            <button key={param} onClick={() => { setSelected(param); setCustomValues([]); setApiResult(null) }}
              className={`chip ${selected === param ? 'selected' : ''}`}
              style={selected === param ? { color: DEMO_TRENDS[param].color, borderColor: DEMO_TRENDS[param].color } : {}}>
              {param}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
          <div>
            {/* Trend alert */}
            {trend.alert && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                style={{
                  padding: '12px 16px', borderRadius: 10, marginBottom: 16,
                  background: isNormal ? 'rgba(0,212,170,0.08)' : 'rgba(255,183,77,0.1)',
                  border: `1px solid ${isNormal ? 'rgba(0,212,170,0.25)' : 'rgba(255,183,77,0.3)'}`,
                  display: 'flex', gap: 10, alignItems: 'flex-start',
                }}>
                <AlertTriangle size={15} style={{ color: isNormal ? 'var(--teal)' : '#FFB74D', flexShrink: 0, marginTop: 2 }} />
                <p style={{ fontSize: '0.82rem', color: isNormal ? 'var(--teal)' : '#FFD080', lineHeight: 1.5 }}>
                  <strong>AI Prediction:</strong> {trend.alert}
                </p>
              </motion.div>
            )}

            {/* Summary stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
              {[
                { label: 'Latest', value: lastActual ? `${lastActual.value} ${trend.unit}` : 'N/A', color: isNormal ? '#00E676' : '#FFB74D' },
                { label: 'Change', value: lastActual && prevActual ? `${delta > 0 ? '+' : ''}${delta}` : '0.0', color: isRising ? '#FF3B4E' : '#00E676' },
                { label: 'Normal Range', value: `${trend.normal_min}–${trend.normal_max}`, color: 'var(--gray)' },
                { label: 'Status', value: lastActual ? (isNormal ? 'Normal' : 'Abnormal') : 'N/A', color: isNormal ? '#00E676' : '#FF3B4E' },
              ].map(({ label, value, color }) => (
                <div key={label} className="glass" style={{ padding: '12px 14px', textAlign: 'center' }}>
                  <div className="section-label" style={{ marginBottom: 4 }}>{label}</div>
                  <div className="font-mono" style={{ color, fontSize: '0.9rem', fontWeight: 700 }}>{value}</div>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 className="font-head" style={{ fontSize: '0.95rem' }}>{selected} — 6-Month Trend</h3>
                <div style={{ display: 'flex', gap: 12, fontSize: '0.72rem', color: 'var(--gray)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ display: 'inline-block', width: 20, height: 2, background: trend.color }} /> Actual
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ display: 'inline-block', width: 20, height: 2, background: trend.color, opacity: 0.4 }} /> Predicted
                  </span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                {displayData.length > 0 ? (
                  <AreaChart data={displayData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`gradient-${selected}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={trend.color} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={trend.color} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    {trend.normal_max < 1000 && (
                      <>
                        <ReferenceLine y={trend.normal_min} stroke="rgba(0,230,118,0.4)" strokeDasharray="4 4" label={{ value: 'Low', fontSize: 10, fill: '#00E676' }} />
                        <ReferenceLine y={trend.normal_max} stroke="rgba(255,59,78,0.4)" strokeDasharray="4 4" label={{ value: 'High', fontSize: 10, fill: '#FF3B4E' }} />
                      </>
                    )}
                    <Area
                      type="monotone" dataKey="value" stroke={trend.color} strokeWidth={2.5}
                      fill={`url(#gradient-${selected})`}
                      strokeDasharray={(d) => d?.predicted ? '6 3' : '0'}
                      dot={(props) => {
                        const { cx, cy, payload } = props
                        if (payload?.predicted) return null
                        return <circle key={cx} cx={cx} cy={cy} r={4} fill={trend.color} stroke="var(--navy)" strokeWidth={2} />
                      }}
                    />
                  </AreaChart>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--gray)', fontSize: '0.85rem' }}>
                    <TrendingUp size={30} style={{ opacity: 0.2, marginBottom: 12 }} />
                    No data points added for {selected} yet.
                  </div>
                )}
              </ResponsiveContainer>
            </div>

            {/* AI Analysis */}
            {apiResult && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="glass" style={{ padding: 20, marginTop: 16, borderLeft: '3px solid var(--teal)' }}>
                <h4 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 10 }}>🤖 AI Analysis</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.6, marginBottom: 8 }}>{apiResult.message}</p>
                {apiResult.recommendation && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--teal)' }}>→ {apiResult.recommendation}</p>
                )}
              </motion.div>
            )}
          </div>

          {/* Right panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Add manual value */}
            <div className="glass" style={{ padding: 18 }}>
              <h3 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 12 }}>+ Add New Value</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                <div>
                  <label className="text-muted" style={{ fontSize: '0.65rem', display: 'block', marginBottom: 3 }}>Date</label>
                  <input type="text" className="input-glass" value={customDate} onChange={e => setCustomDate(e.target.value)} placeholder="May 2025" />
                </div>
                <div>
                  <label className="text-muted" style={{ fontSize: '0.65rem', display: 'block', marginBottom: 3 }}>Value ({trend.unit})</label>
                  <input type="number" className="input-glass" value={customInput} onChange={e => setCustomInput(e.target.value)} placeholder="0.0" step="0.1" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-primary btn-sm" onClick={addCustomValue} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                  <Plus size={13} /> Add
                </button>
                {customValues.length > 0 && (
                  <button onClick={() => setCustomValues([])} className="btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <X size={12} /> Clear
                  </button>
                )}
              </div>
              {customValues.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  {customValues.map((v, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.78rem' }}>
                      <span className="text-muted">{v.date}</span>
                      <span className="font-mono" style={{ color: trend.color }}>{v.value} {trend.unit}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Analyze button */}
            <button className="btn-primary" onClick={analyzeWithAI} disabled={loading}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px' }}>
              {loading ? <><Loader size={15} className="spin-fast" /> Analyzing...</> : <><TrendingUp size={15} /> AI Trend Analysis</>}
            </button>

            {/* All parameters mini */}
            <div className="glass" style={{ padding: 18 }}>
              <h3 className="font-head" style={{ fontSize: '0.85rem', marginBottom: 12 }}>All Parameters</h3>
              {Object.entries(DEMO_TRENDS).map(([param, data]) => {
                const last = data.data.length > 0 ? data.data.filter(d => !d.predicted).slice(-1)[0] : null
                const isOk = last ? (last.value >= data.normal_min && last.value <= data.normal_max) : true
                return (
                  <button key={param} onClick={() => { setSelected(param); setCustomValues([]); setApiResult(null) }}
                    style={{
                      width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 0', background: 'none', border: 'none', cursor: 'pointer',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: last ? (isOk ? '#00E676' : '#FF3B4E') : 'rgba(255,255,255,0.1)' }} />
                      <span style={{ fontSize: '0.8rem', color: selected === param ? 'var(--teal)' : 'var(--gray)' }}>{param}</span>
                    </div>
                    <span className="font-mono" style={{ fontSize: '0.75rem', color: last ? (isOk ? '#00E676' : '#FF3B4E') : 'var(--gray)' }}>
                      {last ? `${last.value} ${data.unit}` : 'N/A'}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
