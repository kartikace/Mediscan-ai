import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { checkInteractions } from '../lib/api'
import { AlertTriangle, Plus, X, Loader, ShieldAlert, Info, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

import { MEDICINE_DATABASE } from '../data/medicines'

const SEVERITY_CONFIG = {
  minor:            { color: '#00B4D8', bg: 'rgba(0,180,216,0.12)', icon: Info,         label: 'Minor' },
  moderate:         { color: '#FFB74D', bg: 'rgba(255,183,77,0.12)', icon: AlertTriangle, label: 'Moderate' },
  major:            { color: '#FF3B4E', bg: 'rgba(255,59,78,0.15)', icon: ShieldAlert,  label: 'Major' },
  contraindicated:  { color: '#FF0033', bg: 'rgba(255,0,51,0.18)',  icon: ShieldAlert,  label: 'Contraindicated' },
}

const DEMO_RESULTS = []

export default function DrugInteractions() {
  const [medicines, setMedicines] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [showSuggestions, setShowSuggestions] = useState(false)

  // Filter suggestions based on input
  const suggestions = MEDICINE_DATABASE.filter(d =>
    input.length > 0 && 
    d.toLowerCase().includes(input.toLowerCase()) && 
    !medicines.includes(d)
  ).sort((a, b) => {
    // Priority to medicines starting with the input
    const aStarts = a.toLowerCase().startsWith(input.toLowerCase())
    const bStarts = b.toLowerCase().startsWith(input.toLowerCase())
    if (aStarts && !bStarts) return -1
    if (!aStarts && bStarts) return 1
    return a.localeCompare(b)
  }).slice(0, 8)

  const addMedicine = (med) => {
    const m = typeof med === 'string' ? med.trim() : ''
    if (!m) return
    if (medicines.find(exist => exist.toLowerCase() === m.toLowerCase())) { 
      toast.error('Already added')
      return 
    }
    if (medicines.length >= 10) { 
      toast.error('Maximum 10 medicines')
      return 
    }
    setMedicines(prev => [...prev, m])
    setInput('')
    setShowSuggestions(false)
  }

  const removeMedicine = (med) => setMedicines(prev => prev.filter(m => m !== med))

  const checkDrugs = async () => {
    if (medicines.length < 2) { toast.error('Add at least 2 medicines to check'); return }
    setLoading(true)
    setResult(null)
    try {
      const data = await checkInteractions(medicines)
      setResult(data)
    } catch {
      toast.error('Interaction check failed. Please try again or check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const overallSafe = result?.safe_to_combine
  const majorCount = result?.interactions?.filter(i => ['major', 'contraindicated'].includes(i.severity)).length || 0

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Drug Interaction Checker</span>
          </h1>
          <p className="text-muted">Enter all medicines you're currently taking — AI checks for dangerous combinations.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
          <div>
            {/* Input */}
            <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
              <h3 className="font-head" style={{ fontSize: '0.92rem', marginBottom: 16 }}>Enter Your Medicines</h3>

              {/* Added medicines */}
              {medicines.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                  {medicines.map(med => (
                    <motion.div key={med} initial={{ scale: 0 }} animate={{ scale: 1 }}
                      style={{ 
                        display: 'flex', alignItems: 'center', gap: 6, 
                        padding: '6px 14px', borderRadius: 20, 
                        background: '#FFFFFF', // White background
                        border: '1px solid #D1D9E0',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)'
                      }}>
                      <span style={{ fontSize: '0.82rem', color: '#1A2B3C', fontWeight: 600 }}>{med}</span>
                      <button onClick={() => removeMedicine(med)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7A8FA0', display: 'flex', padding: 0 }}>
                        <X size={12} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Search input */}
              <div style={{ position: 'relative' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input-glass"
                    value={input}
                    onChange={e => { setInput(e.target.value); setShowSuggestions(true) }}
                    onKeyDown={e => { if (e.key === 'Enter') addMedicine(input) }}
                    placeholder="Type medicine name (e.g. Metformin, Aspirin)..."
                  />
                  <button onClick={() => addMedicine(input)} className="btn-primary"
                    style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Plus size={16} />
                  </button>
                </div>

                {/* Autocomplete suggestions */}
                <AnimatePresence>
                  {showSuggestions && suggestions.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      style={{ 
                        position: 'absolute', top: '100%', left: 0, right: 48, 
                        zIndex: 100, marginTop: 4, 
                        background: '#FFFFFF', // White background
                        border: '1px solid #D1D9E0', 
                        borderRadius: 12, 
                        overflow: 'hidden',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
                      }}>
                      {suggestions.map(s => (
                        <button key={s} onClick={() => addMedicine(s)}
                          style={{ 
                            width: '100%', display: 'block', padding: '12px 16px', 
                            background: 'none', border: 'none', cursor: 'pointer', 
                            textAlign: 'left', 
                            color: '#1A2B3C', // Black/Dark text
                            fontSize: '0.9rem', 
                            borderBottom: '1px solid #FFFFFF',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = '#F0F7FF';
                            e.currentTarget.style.color = '#0066CC';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = 'none';
                            e.currentTarget.style.color = '#1A2B3C';
                          }}>
                          💊 {s}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>



              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>{medicines.length}/10 medicines added</span>
                <button className="btn-primary" onClick={checkDrugs} disabled={loading || medicines.length < 2}
                  style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {loading ? <><Loader size={15} className="spin-fast" /> Checking...</> : <><ShieldAlert size={15} /> Check Interactions</>}
                </button>
              </div>
            </div>

            {/* Results */}
            <AnimatePresence>
              {result && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {/* Summary */}
                  <div className={`glass ${overallSafe ? 'card-green' : 'card-red'}`}
                    style={{ padding: 18, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                    {overallSafe
                      ? <CheckCircle size={24} style={{ color: '#00E676', flexShrink: 0 }} />
                      : <ShieldAlert size={24} style={{ color: '#FF3B4E', flexShrink: 0 }} />}
                    <div>
                      <h3 className="font-head" style={{ fontSize: '1rem', color: overallSafe ? '#00E676' : '#FF3B4E', marginBottom: 4 }}>
                        {overallSafe ? '✅ Generally Safe' : `⚠️ ${majorCount} Significant Interaction${majorCount !== 1 ? 's' : ''} Found`}
                      </h3>
                      <p style={{ fontSize: '0.82rem', color: 'var(--gray-light)' }}>{result.summary}</p>
                    </div>
                  </div>

                  {/* Interaction cards */}
                  {result.interactions?.map((interaction, i) => {
                    const cfg = SEVERITY_CONFIG[interaction.severity] || SEVERITY_CONFIG.minor
                    const Icon = cfg.icon
                    return (
                      <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                        className="glass" style={{ padding: 20, marginBottom: 12, borderLeft: `3px solid ${cfg.color}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Icon size={18} style={{ color: cfg.color, flexShrink: 0 }} />
                            <div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {interaction.drugs.map((d, j) => (
                                  <span key={j} style={{ 
                                    fontSize: '0.72rem', 
                                    padding: '4px 10px', 
                                    background: '#FFFFFF', 
                                    color: '#1A2B3C', 
                                    borderRadius: 6, 
                                    border: '1px solid #D1D9E0',
                                    fontWeight: 600,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4
                                  }}>💊 {d}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                          <span className={`badge badge-${interaction.severity === 'minor' ? 'minor' : interaction.severity === 'moderate' ? 'moderate' : 'major'}`}>
                            {cfg.label}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', marginBottom: 10, lineHeight: 1.6 }}>
                          {interaction.interaction}
                        </p>
                        <div style={{ padding: '10px 14px', borderRadius: 8, background: `${cfg.color}10`, border: `1px solid ${cfg.color}25` }}>
                          <p style={{ fontSize: '0.8rem', color: cfg.color }}>
                            💡 <strong>Recommendation:</strong> {interaction.recommendation}
                          </p>
                        </div>
                      </motion.div>
                    )
                  })}

                  <div className="disclaimer" style={{ marginTop: 16, background: 'rgba(230,126,0,0.08)', border: '1px solid rgba(230,126,0,0.2)', padding: '12px 16px', borderRadius: 8, color: '#A85800', fontSize: '0.85rem' }}>
                    ⚠️ Results are for informational purposes only. Interactions may vary. Consult your pharmacist or doctor before combining medications.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Severity guide */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="glass" style={{ padding: 20 }}>
              <h3 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 14 }}>Severity Levels</h3>
              {Object.entries(SEVERITY_CONFIG).map(([key, cfg]) => {
                const Icon = cfg.icon
                return (
                  <div key={key} style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: cfg.bg, border: `1px solid ${cfg.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon size={16} style={{ color: cfg.color }} />
                    </div>
                    <div>
                      <p className="font-head" style={{ fontSize: '0.82rem', color: cfg.color, marginBottom: 2 }}>{cfg.label}</p>
                      <p className="text-muted" style={{ fontSize: '0.72rem', lineHeight: 1.5 }}>
                        {key === 'minor' && 'Interaction exists but rarely causes problems'}
                        {key === 'moderate' && 'May cause adverse effects — monitor closely'}
                        {key === 'major' && 'Life-threatening — avoid unless critical'}
                        {key === 'contraindicated' && 'Never use together — absolute contraindication'}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="glass" style={{ padding: 18, borderLeft: '3px solid #FFB74D' }}>
              <h4 className="font-head" style={{ fontSize: '0.85rem', color: '#FFB74D', marginBottom: 10 }}>⚠️ High-Risk Combos</h4>
              {[
                'Warfarin + NSAIDs (Ibuprofen, Aspirin)',
                'MAOIs + SSRIs (serotonin syndrome)',
                'Potassium supplements + ACE inhibitors',
                'Statins + Fibrates (rhabdomyolysis risk)',
                'Digoxin + Amiodarone (toxicity)',
                'Metformin + IV Contrast dye (renal risk)',
              ].map((combo, i) => (
                <p key={i} style={{ fontSize: '0.78rem', color: 'var(--gray)', marginBottom: 5 }}>🔴 {combo}</p>
              ))}
            </div>

            <div className="glass" style={{ padding: 16 }}>
              <p className="font-head" style={{ fontSize: '0.82rem', marginBottom: 8 }}>💊 Pharmacist Helpline</p>
              <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: 8 }}>
                For urgent drug interaction queries, consult a registered pharmacist or call:
              </p>
              <a href="tel:1800-180-8080" style={{ color: 'var(--teal)', textDecoration: 'none', fontFamily: 'var(--font-mono)' }}>
                1800-180-8080 (Jan Aushadhi)
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
