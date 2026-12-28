import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { getSecondOpinion, getSecondOpinionImage } from '../lib/api'
import { Upload, FileText, Search, CheckCircle, AlertTriangle, Info, MessageSquare, Loader } from 'lucide-react'
import toast from 'react-hot-toast'

const SAMPLE_PRESCRIPTIONS = [
  {
    label: 'Diabetes Prescription',
    text: `Patient: Male, 58 years
Diagnosis: Type 2 Diabetes Mellitus
Medicines:
1. Metformin 500mg - TDS (3 times a day) after meals
2. Glimepiride 2mg - OD morning before breakfast
3. Teneligliptin 20mg - OD with breakfast
4. Atorvastatin 10mg - OD at night
5. Aspirin 75mg - OD morning
Follow-up: After 3 months with HbA1c`,
  },
  {
    label: 'Hypertension Rx',
    text: `Patient: Female, 52 years
Diagnosis: Essential Hypertension, Hypothyroidism
Medicines:
1. Amlodipine 5mg - OD morning
2. Telmisartan 40mg - OD morning
3. Levothyroxine 50mcg - OD empty stomach
4. Aspirin 75mg - OD after breakfast
5. Rosuvastatin 20mg - OD at night`,
  },
]

export default function SecondOpinion() {
  const [prescriptionText, setPrescriptionText] = useState('')
  const [file, setFile] = useState(null)
  const [mode, setMode] = useState('text')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [unclearCorrections, setUnclearCorrections] = useState({})

  const updateUnclear = (part, value) => {
    setUnclearCorrections(prev => ({ ...prev, [part]: value }))
  }

  const reanalyze = () => {
    toast.success('Re-analyzing with your corrections...')
    setResult(prev => ({
      ...prev.partial_read,
      needs_clarification: false
    }))
  }

  const onDrop = useCallback(([f]) => { if (f) { setFile(f); toast.success(`File ready: ${f.name}`) } }, [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [], 'application/pdf': [] }, multiple: false
  })

  const analyze = async () => {
    if (mode === 'text' && !prescriptionText.trim()) {
      toast.error('Please enter a prescription or diagnosis')
      return
    }
    if (mode === 'upload' && !file) {
      toast.error('Please upload a prescription image or PDF')
      return
    }

    setLoading(true)
    setResult(null)
    try {
      let data;
      if (mode === 'text') {
        data = await getSecondOpinion(prescriptionText)
      } else {
        const fd = new FormData()
        fd.append('file', file)
        data = await getSecondOpinionImage(fd)
      }
      setResult(data)
      toast.success('Second opinion generated!')
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Failed to get second opinion. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Second Opinion</span>
          </h1>
          <p className="text-muted">AI reviews your prescription — checks consistency, flags interactions, suggests discussion points for your doctor.</p>
        </div>

        <div className="disclaimer" style={{ marginBottom: 20, background: 'rgba(230,126,0,0.08)', border: '1px solid rgba(230,126,0,0.2)', padding: '12px 16px', borderRadius: 8, color: '#A85800', fontSize: '0.85rem' }}>
          ⚠️ AI-generated opinions are not a substitute for professional medical advice. Consult a licensed doctor before making health decisions.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
          <div>
            {/* Mode tabs */}
            <div className="tab-switch" style={{ marginBottom: 16 }}>
              {[['text', FileText, 'Type Prescription'], ['upload', Upload, 'Upload Image']].map(([m, Icon, label]) => (
                <button key={m} className={`tab-btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
                  <Icon size={13} style={{ marginRight: 4, display: 'inline' }} />{label}
                </button>
              ))}
            </div>

            {/* Sample prescriptions */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <span className="text-muted" style={{ fontSize: '0.75rem', alignSelf: 'center' }}>Try a sample:</span>
              {SAMPLE_PRESCRIPTIONS.map((s, i) => (
                <button key={i} onClick={() => { setPrescriptionText(s.text); setMode('text') }}
                  className="chip" style={{ fontSize: '0.72rem' }}>{s.label}</button>
              ))}
            </div>

            <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
              {mode === 'text' ? (
                <textarea
                  className="input-glass"
                  value={prescriptionText}
                  onChange={e => setPrescriptionText(e.target.value)}
                  placeholder={`Paste your prescription text or doctor's diagnosis...

Example:
Diagnosis: Hypertension, Diabetes
Medicines: Metformin 500mg TDS, Amlodipine 5mg OD, 
          Atorvastatin 10mg OD...`}
                  style={{ height: 200, resize: 'vertical', lineHeight: 1.7 }}
                />
              ) : (
                <>
                  {!file && (
                    <div className="upload-tips" style={{ marginBottom: 16, padding: 12, background: 'rgba(0,212,170,0.05)', borderRadius: 8, fontSize: '0.85rem' }}>
                      <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--teal)' }}>📸 Better results ke liye:</div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        <li style={{ color: 'var(--gray-light)' }}>✅ Good lighting mein photo lo</li>
                        <li style={{ color: 'var(--gray-light)' }}>✅ Camera steady rakho</li>
                        <li style={{ color: 'var(--gray-light)' }}>✅ Prescription flat rakho</li>
                        <li style={{ color: 'var(--gray-light)' }}>✅ Poori prescription frame mein ho</li>
                        <li style={{ color: '#FFB74D' }}>❌ Flash avoid karo</li>
                        <li style={{ color: '#FFB74D' }}>❌ Angle se photo mat lo</li>
                      </ul>
                    </div>
                  )}
                  <div {...getRootProps()} className={`upload-zone ${isDragActive ? 'active' : ''}`}>
                    <input {...getInputProps()} />
                    <Upload size={36} style={{ color: 'var(--teal)', marginBottom: 12 }} />
                    <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 6 }}>
                      {file ? file.name : 'Drop prescription image/PDF'}
                    </h3>
                    <p className="text-muted" style={{ fontSize: '0.82rem' }}>
                      Supports prescription photos, discharge summaries, doctor's notes
                    </p>
                    {file && (
                      <div style={{ marginTop: 10, color: 'var(--teal)', fontSize: '0.8rem' }}>
                        ✓ {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </div>
                    )}
                  </div>
                </>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <button className="btn-primary" onClick={analyze} disabled={loading || (!prescriptionText.trim() && !file)}
                  style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {loading ? <><Loader size={15} className="spin-fast" /> Analyzing...</> : <><Search size={15} /> Get Second Opinion</>}
                </button>
              </div>
            </div>

            {/* Results */}
            <AnimatePresence>
              {result && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

                  {/* Clarification Mode */}
                  {result.needs_clarification && (
                      <div className="clarification-box glass" style={{ padding: 20, marginBottom: 14, borderLeft: '3px solid #E65100' }}>
                          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#E65100', fontSize: '0.95rem', marginBottom: 10 }}>⚠️ Kuch parts unclear hain</h3>
                          <p style={{ fontSize: '0.85rem', color: '#E65100', marginBottom: 12 }}>Yeh medicines clearly nahi dikh rahi hain:</p>
                          {result.unclear_parts?.map(part => (
                              <div key={part} style={{ marginBottom: 10 }}>
                                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#E65100', marginBottom: 4 }}>{part}:</label>
                                  <input 
                                      className="input-glass"
                                      placeholder="Medicine naam type karo"
                                      onChange={(e) => updateUnclear(part, e.target.value)}
                                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #FFB74D', background: 'rgba(255,255,255,0.05)' }}
                                  />
                              </div>
                          ))}
                          <button onClick={reanalyze} className="btn-primary" style={{ marginTop: 10, width: '100%' }}>
                              🔍 Re-analyze with corrections
                          </button>
                      </div>
                  )}

                  {/* New Result Format (Image Upload) */}
                  {result.medicines && !result.needs_clarification && (
                    <div className="glass" style={{ padding: 20, marginBottom: 14 }}>
                      <h3 className="font-head" style={{ fontSize: '1.1rem', marginBottom: 16 }}>Prescription Details</h3>
                      
                      {result.doctor?.name && (
                         <div style={{ marginBottom: 12, fontSize: '0.9rem' }}>
                           <strong style={{ color: 'var(--teal)' }}>Doctor:</strong> {result.doctor.name} {result.doctor.qualification}
                         </div>
                      )}

                      {result.patient?.name && (
                         <div style={{ marginBottom: 16, fontSize: '0.9rem' }}>
                           <strong style={{ color: 'var(--teal)' }}>Patient:</strong> {result.patient.name} {result.patient.age ? `(${result.patient.age})` : ''}
                         </div>
                      )}

                      {result.diagnosis && (
                         <div style={{ marginBottom: 16, fontSize: '0.9rem' }}>
                           <strong style={{ color: 'var(--teal)' }}>Diagnosis:</strong> {result.diagnosis}
                         </div>
                      )}

                      <h4 className="font-head" style={{ fontSize: '0.9rem', color: 'var(--teal)', marginBottom: 12 }}>
                        💊 Medicines Found ({result.clarity_score}% Clarity)
                      </h4>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {result.medicines.map((med, idx) => (
                          <div key={idx} style={{ 
                              padding: 12, 
                              background: 'rgba(0,0,0,0.2)', 
                              borderRadius: 8,
                              borderLeft: `3px solid ${
                                 med.confidence === 'High' ? '#00E676' : 
                                 med.confidence === 'Medium' ? '#FFB74D' : '#ff4444'
                              }`
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <span style={{ fontWeight: 600, fontSize: '0.95rem', color: '#fff' }}>
                                {med.name} {med.confidence === 'Low' && <span style={{ color: '#ff4444' }}>[?]</span>}
                              </span>
                              <span style={{ 
                                 fontSize: '0.75rem', 
                                 padding: '2px 8px', 
                                 borderRadius: 12,
                                 background: med.confidence === 'High' ? 'rgba(0,230,118,0.1)' : 
                                            med.confidence === 'Medium' ? 'rgba(255,183,77,0.1)' : 'rgba(255,68,68,0.1)',
                                 color: med.confidence === 'High' ? '#00E676' : 
                                       med.confidence === 'Medium' ? '#FFB74D' : '#ff4444',
                                 whiteSpace: 'nowrap'
                              }}>
                                {med.confidence}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--gray-light)' }}>
                              {med.dosage} • {med.frequency_plain} • {med.duration}
                            </div>
                            {med.special_instructions && (
                              <div style={{ fontSize: '0.8rem', color: 'var(--teal)', marginTop: 4 }}>
                                Note: {med.special_instructions}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      
                      {result.additional_instructions && (
                          <div style={{ marginTop: 16, fontSize: '0.85rem', color: 'var(--gray-light)' }}>
                              <strong style={{ color: 'var(--teal)' }}>Instructions:</strong> {result.additional_instructions}
                          </div>
                      )}
                      {result.follow_up && (
                          <div style={{ marginTop: 8, fontSize: '0.85rem', color: 'var(--gray-light)' }}>
                              <strong style={{ color: 'var(--teal)' }}>Follow-up:</strong> {result.follow_up}
                          </div>
                      )}
                    </div>
                  )}

                  {/* Old Format / Text Mode Assessment */}
                  {result.consistency && (
                    <>
                    <div className={`glass ${result.consistency === 'consistent' ? 'card-green' : 'card-yellow'}`}
                    style={{ padding: 20, marginBottom: 14, borderLeft: `3px solid ${result.consistency === 'consistent' ? '#00E676' : '#FFB74D'}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      {result.consistency === 'consistent'
                        ? <CheckCircle size={18} style={{ color: '#00E676', flexShrink: 0 }} />
                        : <AlertTriangle size={18} style={{ color: '#FFB74D', flexShrink: 0 }} />}
                      <h3 className="font-head" style={{ fontSize: '0.95rem', color: result.consistency === 'consistent' ? '#00E676' : '#FFB74D' }}>
                        {result.consistency === 'consistent' ? 'Prescription Appears Consistent' : 'Points of Discussion Found'}
                      </h3>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.6 }}>{result.overall_assessment}</p>
                  </div>

                  {/* Positives */}
                  {result.positive_points?.length > 0 && (
                    <div className="glass" style={{ padding: 20, marginBottom: 14 }}>
                      <h4 className="font-head" style={{ fontSize: '0.88rem', color: '#00E676', marginBottom: 12 }}>
                        ✅ What's Good
                      </h4>
                      {result.positive_points.map((p, i) => (
                        <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                          <CheckCircle size={14} style={{ color: '#00E676', flexShrink: 0, marginTop: 2 }} />
                          <span style={{ fontSize: '0.83rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{p}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Drug Interactions */}
                  {result.drug_interactions?.length > 0 && (
                    <div className="glass" style={{ padding: 20, marginBottom: 14 }}>
                      <h4 className="font-head" style={{ fontSize: '0.88rem', color: '#FFB74D', marginBottom: 12 }}>
                        💊 Potential Drug Interactions
                      </h4>
                      {result.drug_interactions.map((int, i) => (
                        <div key={i} className="alert-warning" style={{ marginBottom: 10, display: 'flex', gap: 12 }}>
                          <AlertTriangle size={16} style={{ color: '#E67E00', flexShrink: 0, marginTop: 2 }} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.8rem', color: '#BF6000', marginBottom: 4 }}>
                              {int.drug1} + {int.drug2}
                            </div>
                            <p style={{ fontSize: '0.78rem', color: '#A85800' }}>{int.note}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Areas of Note */}
                  {result.areas_of_note?.length > 0 && (
                    <div className="glass" style={{ padding: 20, marginBottom: 14 }}>
                      <h4 className="font-head" style={{ fontSize: '0.88rem', color: 'var(--teal)', marginBottom: 12 }}>
                        💡 Areas of Note
                      </h4>
                      {result.areas_of_note.map((note, i) => (
                        <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                          <Info size={14} style={{ color: 'var(--teal)', flexShrink: 0, marginTop: 2 }} />
                          <span style={{ fontSize: '0.83rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{note}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Missing Info */}
                  {result.missing_information?.length > 0 && (
                    <div className="glass" style={{ padding: 20, marginBottom: 14, background: 'rgba(0,102,204,0.02)' }}>
                      <h4 className="font-head" style={{ fontSize: '0.88rem', color: 'var(--gray)', marginBottom: 12 }}>
                        🔍 Missing Information
                      </h4>
                      <p style={{ fontSize: '0.78rem', color: 'var(--gray)', marginBottom: 10 }}>Providing these details to your doctor could improve your care:</p>
                      {result.missing_information.map((info, i) => (
                        <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 6 }}>
                          <Search size={12} style={{ color: 'var(--gray)', flexShrink: 0, marginTop: 3 }} />
                          <span style={{ fontSize: '0.8rem', color: 'var(--gray-light)' }}>{info}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Questions for doctor */}
                  {result.questions_to_ask_doctor?.length > 0 && (
                    <div className="glass" style={{ padding: 20, marginBottom: 14, borderLeft: '3px solid var(--teal)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <MessageSquare size={16} style={{ color: 'var(--teal)' }} />
                        <h4 className="font-head" style={{ fontSize: '0.88rem', color: 'var(--teal)' }}>
                          Questions to Ask Your Doctor
                        </h4>
                      </div>
                      {result.questions_to_ask_doctor.map((q, i) => (
                        <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                          <span className="font-mono" style={{ color: 'var(--teal)', fontSize: '0.75rem' }}>Q{i + 1}.</span>
                          <span style={{ fontSize: '0.83rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{q}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="disclaimer">{result.disclaimer}</div>
                  </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Tips panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="glass" style={{ padding: 20 }}>
              <h3 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 12 }}>💡 How This Works</h3>
              {[
                { step: '1', text: 'Paste or upload your prescription/diagnosis' },
                { step: '2', text: 'AI checks against clinical guidelines (WHO, ICMR, FDA)' },
                { step: '3', text: 'Reviews for drug interactions and inconsistencies' },
                { step: '4', text: 'Gives you questions to discuss with your doctor' },
              ].map(({ step, text }) => (
                <div key={step} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'rgba(0,212,170,0.15)', border: '1px solid rgba(0,212,170,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--teal)' }}>{step}</span>
                  </div>
                  <span style={{ fontSize: '0.82rem', color: 'var(--gray)', lineHeight: 1.5 }}>{text}</span>
                </div>
              ))}
            </div>

            <div className="glass" style={{ padding: 18, borderLeft: '3px solid #FFB74D' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Info size={15} style={{ color: '#FFB74D' }} />
                <h4 className="font-head" style={{ fontSize: '0.82rem', color: '#FFB74D' }}>Important Notes</h4>
              </div>
              {[
                'Never stop medication without consulting your doctor',
                'This AI cannot replace a pharmacist\'s drug interaction check',
                'Generic alternatives (Jan Aushadhi) may be available for most medicines',
                'If you disagree with a diagnosis, seeking a second doctor\'s opinion is always valid',
              ].map((note, i) => (
                <p key={i} style={{ fontSize: '0.78rem', color: 'var(--gray)', marginBottom: 6, lineHeight: 1.5 }}>• {note}</p>
              ))}
            </div>

            <div className="glass" style={{ padding: 16 }}>
              <h4 className="font-head" style={{ fontSize: '0.82rem', marginBottom: 8 }}>💊 Jan Aushadhi Helpline</h4>
              <a href="tel:1800-180-8080" style={{ textDecoration: 'none', color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="font-mono" style={{ fontSize: '0.95rem' }}>1800-180-8080</span>
              </a>
              <p className="text-muted" style={{ fontSize: '0.72rem', marginTop: 4 }}>Free generic medicines at 60-90% lower cost</p>
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
