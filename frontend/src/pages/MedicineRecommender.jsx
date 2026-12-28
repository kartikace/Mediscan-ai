import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { recommendMedicines } from '../lib/api'
import { Pill, Search, Loader, ChevronDown, ChevronUp, Clock, AlertTriangle, CheckCircle, Calendar, RefreshCw, XCircle, Bell, Beaker } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

const COMMON_CONDITIONS = [
  'Type 2 Diabetes', 'Hypertension', 'Anemia', 'Hypothyroidism', 'GERD/Acid Reflux',
  'Asthma', 'UTI', 'Migraine', 'Arthritis', 'Depression/Anxiety', 'High Cholesterol', 'Vitamin D Deficiency',
]

function MedicineCard({ med, index }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      className="glass glass-hover" style={{ overflow: 'hidden' }}>
      <div style={{ padding: 20, cursor: 'pointer' }} onClick={() => setOpen(!open)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--teal)', boxShadow: '0 0 6px var(--teal)' }} />
              <h3 className="font-head" style={{ fontSize: '1rem' }}>{med.name}</h3>
              <span className={`badge ${med.is_otc ? 'badge-normal' : 'badge-info'}`}>{med.is_otc ? '🟢 OTC' : '🔵 Rx Only'}</span>
              {med.jan_aushadhi_available && <span className="badge" style={{ background: 'rgba(0,230,118,0.1)', color: '#00E676', border: '1px solid rgba(0,230,118,0.3)' }}>Jan Aushadhi ✓</span>}
            </div>
            <p className="text-muted" style={{ fontSize: '0.8rem', marginLeft: 18 }}>Generic: <span style={{ color: 'var(--white)' }}>{med.generic}</span> · {med.class}</p>
          </div>
          <div style={{ textAlign: 'right', marginLeft: 16 }}>
            <div className="font-mono text-teal" style={{ fontSize: '0.95rem', fontWeight: 700 }}>{med.dosage}</div>
            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{med.frequency} · {med.duration}</div>
            {open ? <ChevronUp size={16} style={{ color: 'var(--gray)', marginTop: 4 }} /> : <ChevronDown size={16} style={{ color: 'var(--gray)', marginTop: 4 }} />}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div style={{ padding: '0 20px 20px', borderTop: '1px solid rgba(0,212,170,0.1)' }}>
              <div style={{ paddingTop: 16 }}>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--gray)', marginBottom: 16 }}>
                  <strong style={{ color: 'var(--teal)' }}>How it works:</strong> {med.mechanism}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                  {med.side_effects_common?.length > 0 && (
                    <div>
                      <p className="font-mono text-muted" style={{ fontSize: '0.65rem', letterSpacing: '1px', marginBottom: 6 }}>COMMON SIDE EFFECTS</p>
                      {med.side_effects_common.map((s, i) => <div key={i} style={{ fontSize: '0.82rem', color: '#FFB74D', marginBottom: 2 }}>• {s}</div>)}
                    </div>
                  )}
                  {med.side_effects_serious?.length > 0 && (
                    <div>
                      <p className="font-mono text-muted" style={{ fontSize: '0.65rem', letterSpacing: '1px', marginBottom: 6 }}>SERIOUS (RARE)</p>
                      {med.side_effects_serious.map((s, i) => <div key={i} style={{ fontSize: '0.82rem', color: '#FF3B4E', marginBottom: 2 }}>⚠ {s}</div>)}
                    </div>
                  )}
                </div>
                {med.contraindications?.length > 0 && (
                  <div style={{ background: 'rgba(255,59,78,0.08)', border: '1px solid rgba(255,59,78,0.2)', borderRadius: 8, padding: 12, marginBottom: 10 }}>
                    <p className="font-mono" style={{ fontSize: '0.65rem', color: '#FF3B4E', marginBottom: 6 }}>DO NOT TAKE IF</p>
                    {med.contraindications.map((c, i) => <div key={i} style={{ fontSize: '0.82rem', color: 'var(--gray)', marginBottom: 2 }}>🚫 {c}</div>)}
                  </div>
                )}
                {med.drug_interactions?.length > 0 && (
                  <p style={{ fontSize: '0.82rem', marginBottom: 8 }}>
                    <span className="text-muted">Drug Interactions: </span>
                    <span style={{ color: '#FFB74D' }}>{med.drug_interactions.join(', ')}</span>
                  </p>
                )}
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {med.indian_brands?.length > 0 && (
                    <p style={{ fontSize: '0.82rem' }}><span className="text-muted">Indian brands: </span><span className="text-teal">{med.indian_brands.join(', ')}</span></p>
                  )}
                  {med.approx_cost_inr && (
                    <p style={{ fontSize: '0.82rem' }}><span className="text-muted">Cost: </span><span>₹{med.approx_cost_inr}</span></p>
                  )}
                </div>

                {/* --- NEW SECTIONS --- */}
                {med.schedule && (
                  <div style={{ marginTop: 24, padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
                    <h4 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 12, color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 6 }}><Clock size={16} /> Medicine Schedule</h4>
                    
                    <div style={{ display: 'grid', gap: 10, marginBottom: 8 }}>
                      {med.schedule.timing?.map((t, idx) => {
                        let bgColor = 'rgba(255,255,255,0.05)';
                        let borderColor = 'var(--glass-border)';
                        const tLower = (t.time || '').toLowerCase();
                        if (tLower.includes('morning') || tLower.includes('subah')) { bgColor = 'rgba(255, 183, 77, 0.1)'; borderColor = 'rgba(255, 183, 77, 0.3)'; }
                        else if (tLower.includes('afternoon') || tLower.includes('dopahar') || tLower.includes('day')) { bgColor = 'rgba(66, 165, 245, 0.1)'; borderColor = 'rgba(66, 165, 245, 0.3)'; }
                        else if (tLower.includes('night') || tLower.includes('evening') || tLower.includes('raat')) { bgColor = 'rgba(171, 71, 188, 0.1)'; borderColor = 'rgba(171, 71, 188, 0.3)'; }

                        return (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: bgColor, border: `1px solid ${borderColor}`, borderRadius: 8 }}>
                            <div style={{ fontSize: '1.5rem' }}>{t.emoji || '💊'}</div>
                            <div>
                              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--white)' }}>{t.time}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>{t.when}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--teal)', marginTop: 2 }}>{t.dose} {med.schedule.with_water && `• ${med.schedule.with_water}`}</div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {med.combinations && (
                  <div style={{ marginTop: 16, padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
                    <h4 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 12, color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 6 }}><Beaker size={16} /> Combination Guide</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      <div>
                        <p style={{ fontSize: '0.75rem', color: '#00E676', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle size={14} /> Saath mein lo</p>
                        {med.combinations.take_with?.length > 0 ? med.combinations.take_with.map((item, idx) => <div key={idx} style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 4 }}>• {item}</div>) : <div style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>None</div>}
                      </div>
                      <div>
                        <p style={{ fontSize: '0.75rem', color: '#FF3B4E', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}><AlertTriangle size={14} /> Avoid karo</p>
                        {med.combinations.avoid_with?.map((item, idx) => <div key={idx} style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 4 }}>• {item}</div>)}
                        {med.combinations.food_interactions?.map((item, idx) => <div key={idx} style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 4 }}>• {item}</div>)}
                        {(!med.combinations.avoid_with?.length && !med.combinations.food_interactions?.length) && <div style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>None</div>}
                      </div>
                    </div>
                    {med.combinations.timing_gap && (
                      <div style={{ marginTop: 12, padding: 8, background: 'rgba(255, 183, 77, 0.1)', borderRadius: 6, fontSize: '0.8rem', color: '#FFB74D' }}>
                        🕐 <strong>Timing gap:</strong> {med.combinations.timing_gap}
                      </div>
                    )}
                  </div>
                )}

                {med.duration_guide && (
                  <div style={{ marginTop: 16, padding: 16, background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
                    <h4 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 12, color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={16} /> Duration & Tests</h4>
                    <div style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Calendar size={16} style={{ color: 'var(--gray)', marginTop: 2, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>Kitne time tak</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--white)' }}>{med.duration_guide.recommended_duration}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <RefreshCw size={16} style={{ color: 'var(--gray)', marginTop: 2, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>Review kab</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--white)' }}>{med.duration_guide.review_after}</div>
                        </div>
                      </div>
                      {med.duration_guide.stop_if?.length > 0 && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <XCircle size={16} style={{ color: '#FF3B4E', marginTop: 2, flexShrink: 0 }} />
                          <div>
                            <div style={{ fontSize: '0.75rem', color: '#FF3B4E' }}>Band karo agar</div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>{med.duration_guide.stop_if.join(', ')}</div>
                          </div>
                        </div>
                      )}
                      {med.duration_guide.follow_up_test?.length > 0 && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Beaker size={16} style={{ color: 'var(--teal)', marginTop: 2, flexShrink: 0 }} />
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--teal)' }}>Tests karwao</div>
                            {med.duration_guide.follow_up_test.map((t, idx) => (
                              <div key={idx} style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>• {t}</div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function MedicineRecommender() {
  const [condition, setCondition] = useState('')
  const [age, setAge] = useState(30)
  const [currentMeds, setCurrentMeds] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const recommend = async (cond) => {
    const c = cond || condition.trim()
    if (!c) { toast.error('Enter a condition'); return }
    
    // BUG 3: Strict age validation
    if (age < 1 || age > 120 || String(age).startsWith('0')) {
      toast.error('Please enter valid age (1-120)');
      return
    }

    setLoading(true)
    setResult(null)
    try {
      const medsArray = currentMeds.split(',').map(m => m.trim()).filter(m => m)
      const data = await recommendMedicines(c, age, [], medsArray)
      
      // BUG 1: Handle clarification needed
      if (data.clarification_needed) {
        toast.error(data.message);
        setResult(null);
      } else {
        setResult(data)
      }
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}><span className="gradient-text">Medicine Guide</span></h1>
          <p className="text-muted">Get medicine information with Indian brands, Jan Aushadhi alternatives, side effects and more.</p>
        </div>

        <div className="glass" style={{ padding: 24, marginBottom: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--gray)', marginLeft: 4 }}>Condition to treat</label>
              <input className="input-glass" value={condition}
                onChange={e => setCondition(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && recommend()}
                placeholder="e.g. Type 2 Diabetes, Hypertension..." />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--gray)', marginLeft: 4 }}>Medicines you already take (optional)</label>
              <input className="input-glass" value={currentMeds}
                onChange={e => setCurrentMeds(e.target.value)}
                placeholder="e.g. Metformin, Amlodipine..." />
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="text-muted" style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>Patient Age:</span>
              <input 
                type="number" 
                className="input-glass" 
                value={age} 
                onChange={e => {
                  const val = e.target.value;
                  // BUG 3: Prevent leading zeros and keep within range
                  if (val === '') {
                    setAge('');
                  } else {
                    const parsed = parseInt(val);
                    if (!isNaN(parsed)) {
                      setAge(parsed);
                    }
                  }
                }} 
                onBlur={() => {
                  if (age < 1) setAge(1);
                  if (age > 120) setAge(120);
                }}
                style={{ width: 70 }} 
                min={1} 
                max={120} 
              />
            </div>
            <button className="btn-primary" onClick={() => recommend()} disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              {loading ? <><Loader size={16} className="spin-slow" /> Analyzing Interactions...</> : <><Search size={16} /> Get Safe Medicines</>}
            </button>
          </div>
          
          <div>
            <p className="text-muted" style={{ fontSize: '0.7rem', marginBottom: 8 }}>COMMON CONDITIONS</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {COMMON_CONDITIONS.map(c => (
                <button key={c} onClick={() => recommend(c)} style={{
                  background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.2)',
                  borderRadius: 6, padding: '5px 12px', cursor: 'pointer', color: 'var(--gray)', fontSize: '0.8rem',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.target.style.color = 'var(--teal)'; e.target.style.borderColor = 'rgba(0,212,170,0.5)' }}
                onMouseLeave={e => { e.target.style.color = 'var(--gray)'; e.target.style.borderColor = 'rgba(0,212,170,0.2)' }}
                >{c}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="disclaimer" style={{ marginBottom: 20, background: 'rgba(230,126,0,0.08)', border: '1px solid rgba(230,126,0,0.2)', padding: '12px 16px', borderRadius: 8, color: '#A85800', fontSize: '0.85rem' }}>⚠️ This is educational information only. MediScan AI does not prescribe medicines. Always consult a registered medical practitioner (RMP). Never self-medicate with prescription drugs.</div>

        {loading && (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <div className="spin-slow" style={{ fontSize: '3rem', marginBottom: 16 }}>⚕</div>
            <p className="text-muted">AI is preparing medicine guidance...</p>
          </div>
        )}

        <AnimatePresence>
          {result && !loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 className="font-head" style={{ fontSize: '1.2rem' }}>
                  Medicines for <span className="gradient-text">{result.condition}</span>
                </h2>
                <span className="badge badge-info">{result.medicines?.length || 0} medicines</span>
              </div>
              <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
                {result.medicines?.map((med, i) => <MedicineCard key={i} med={med} index={i} />)}
              </div>
              {result.non_pharmacological?.length > 0 && (
                <div className="glass" style={{ padding: 20, marginBottom: 12 }}>
                  <h3 className="font-head" style={{ marginBottom: 12, fontSize: '1rem' }}>🌱 Non-Medicine Approaches</h3>
                  {result.non_pharmacological.map((tip, i) => <p key={i} style={{ fontSize: '0.875rem', color: 'var(--gray)', marginBottom: 4 }}>• {tip}</p>)}
                </div>
              )}
              {result.when_to_see_doctor && (
                <div className="glass" style={{ padding: 16, borderLeft: '3px solid #FF3B4E' }}>
                  <p className="font-mono" style={{ fontSize: '0.65rem', color: '#FF3B4E', marginBottom: 4 }}>SEE DOCTOR IMMEDIATELY IF</p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gray)' }}>{result.when_to_see_doctor}</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AppLayout>
  )
}
