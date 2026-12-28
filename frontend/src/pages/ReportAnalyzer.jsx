import { useState, useCallback, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { analyzeReportText, analyzeReportImage, compareReports } from '../lib/api'
import { Upload, FileText, ChevronRight, AlertTriangle, CheckCircle, TrendingUp, Pill, Loader, Stethoscope, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'

const STEPS = ['Upload', 'Processing', 'Summary', 'Details']

const SAMPLES = {}

const SEVERITY_COLOR = {
  critical:    '#FF3B4E',
  high:        '#FF3B4E',
  borderline:  '#FFB74D',
  normal:      '#00E676',
}

const URGENCY_BADGE = {
  emergency: { color: '#FF3B4E', bg: 'rgba(255,59,78,0.15)', text: '🚨 EMERGENCY' },
  urgent:    { color: '#FF3B4E', bg: 'rgba(255,59,78,0.1)', text: '⚠️ Urgent' },
  soon:      { color: '#FFB74D', bg: 'rgba(255,183,77,0.1)', text: '📅 See Doctor Soon' },
  routine:   { color: '#00E676', bg: 'rgba(0,230,118,0.1)', text: '✅ Routine Follow-up' },
}

function StepIndicator({ step, onStepClick }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, marginBottom: 28 }}>
      {STEPS.map((s, i) => {
        const isDone = i < step
        const isActive = i === step
        const canClick = isDone || isActive
        return (
          <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, cursor: canClick ? 'pointer' : 'default' }}
              onClick={() => canClick && onStepClick && onStepClick(i)}>
              <motion.div
                animate={{ scale: isActive ? 1.1 : 1 }}
                style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: isDone ? '#00E676' : isActive ? 'var(--teal)' : 'rgba(255,255,255,0.07)',
                  border: `2px solid ${isDone ? '#00E676' : isActive ? 'var(--teal)' : 'rgba(255,255,255,0.15)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.8rem', fontFamily: 'var(--font-head)',
                  color: isDone || isActive ? 'var(--navy)' : 'var(--gray)',
                  boxShadow: isActive ? '0 0 12px rgba(0,212,170,0.5)' : 'none',
                }}>
                {isDone ? '✓' : i + 1}
              </motion.div>
              <span style={{ fontSize: '0.65rem', color: isActive ? 'var(--teal)' : 'var(--gray)', whiteSpace: 'nowrap' }}>{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{ width: 60, height: 1, background: isDone ? '#00E676' : 'rgba(255,255,255,0.1)', margin: '0 6px', marginBottom: 18 }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function ReportAnalyzer() {
  const [activeTab, setActiveTab] = useState('analyze')
  const [oldReportText, setOldReportText] = useState('')
  const [newReportText, setNewReportText] = useState('')
  const [step, setStep] = useState(0)
  const [uploadMode, setUploadMode] = useState('upload')
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [oldFile, setOldFile] = useState(null)
  const [newFile, setNewFile] = useState(null)
  const [oldTab, setOldTab] = useState('upload')
  const [newTab, setNewTab] = useState('upload')

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (!selectedFile) return
    
    // Validate
    const allowed = [
      'image/jpeg', 
      'image/png',
      'application/pdf'
    ]
    if (!allowed.includes(selectedFile.type)) {
      toast.error('Only PDF, JPG, PNG allowed!')
      return
    }
    
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('Max 10MB allowed!')
      return
    }
    
    setFile(selectedFile)
    
    // Preview for images
    if (selectedFile.type.includes('image')) {
      const reader = new FileReader()
      reader.onload = (e) => 
        setPreview(e.target.result)
      reader.readAsDataURL(selectedFile)
    } else {
      setPreview(null)
    }
  }
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [activeSection, setActiveSection] = useState('summary')

  const onDrop = useCallback(([f]) => { if (f) { setFile(f); toast.success(`${f.name} ready!`) } }, [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [], 'application/pdf': [] }, multiple: false
  })

  const analyze = async () => {
    if (activeTab === 'compare') {
      const hasOld = (oldTab === 'upload' && oldFile) || (oldTab === 'text' && oldReportText.trim())
      const hasNew = (newTab === 'upload' && newFile) || (newTab === 'text' && newReportText.trim())
      if (!hasOld || !hasNew) { toast.error('Please provide both old and new reports'); return }
      setLoading(true)
      setStep(1)
      setResult(null)
      try {
        let data
        if (oldFile || newFile) {
          // File-based compare — send as FormData
          const token = localStorage.getItem('mediscan_token') || sessionStorage.getItem('mediscan_token')
          const formData = new FormData()
          if (oldFile) formData.append('old_file', oldFile)
          else formData.append('old_text', oldReportText)
          if (newFile) formData.append('new_file', newFile)
          else formData.append('new_text', newReportText)
          const resp = await fetch('/api/analyze/compare-files', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData,
          })
          data = await resp.json()
        } else {
          data = await compareReports(oldReportText, newReportText)
        }
        setResult(data)
        setStep(2)
        toast.success('Reports compared!')
      } catch (err) {
        toast.error('Comparison failed. Please try again.')
        setStep(0)
      } finally {
        setLoading(false)
      }
      return
    }

    if (uploadMode === 'text' && !text.trim()) { toast.error('Paste your report text first'); return }
    if (uploadMode !== 'text' && !file) { toast.error('Upload a file first'); return }
    setLoading(true)
    setStep(1)
    setResult(null)
    try {
      let data
      if (uploadMode === 'text') {
        const formData = new FormData()
        formData.append('text', text)
        data = await analyzeReportText(text)
      } else {
        const formData = new FormData()
        formData.append('file', file)
        data = await analyzeReportImage(formData)
      }
      setResult(data)
      console.log('[ReportAnalyzer] API result JSON:', JSON.stringify(data, null, 2))
      setStep(2)
      toast.success('Report analyzed!')
    } catch (err) {
      toast.error('Analysis failed. Please try again or check your internet connection.')
      setStep(0)
    } finally {
      setLoading(false)
    }
  }

  const urgency = result ? (URGENCY_BADGE[result.urgency] || URGENCY_BADGE.routine) : null

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Report Analyzer</span>
          </h1>
          <p className="text-muted">Upload or paste your medical report — AI explains everything in plain language.</p>
        </div>

        <StepIndicator step={step} onStepClick={(s) => { if (result && s >= 2) setStep(s) }} />

        {/* Step 0 — Upload */}
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="glass" style={{ padding: 28, marginBottom: 20 }}>
                {/* Main Tab toggle */}
                <div className="tab-switch" style={{ marginBottom: 20 }}>
                  <button className={`tab-btn ${activeTab === 'analyze' ? 'active' : ''}`} onClick={() => { setActiveTab('analyze'); setResult(null); setStep(0); }}>
                    Analyze Report
                  </button>
                  <button className={`tab-btn ${activeTab === 'compare' ? 'active' : ''}`} onClick={() => { setActiveTab('compare'); setResult(null); setStep(0); }}>
                    Compare Reports
                  </button>
                </div>

                {activeTab === 'compare' ? (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                      {/* OLD REPORT CARD */}
                      <div style={{ flex: '1 1 300px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, padding: 18 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                          <span style={{ fontSize: '1.1rem' }}>📄</span>
                          <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--gray-light)' }}>Old Report</span>
                        </div>
                        {/* Mini tab switch */}
                        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                          {['upload', 'text'].map(t => (
                            <button key={t} onClick={() => setOldTab(t)}
                              style={{
                                flex: 1, padding: '7px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                                background: oldTab === t ? 'rgba(0,212,170,0.15)' : 'rgba(255,255,255,0.05)',
                                color: oldTab === t ? 'var(--teal)' : 'var(--gray)',
                                fontSize: '0.78rem', fontWeight: oldTab === t ? 700 : 400, transition: 'all 0.15s',
                              }}>
                              {t === 'upload' ? '📤 Upload' : '✍️ Type'}
                            </button>
                          ))}
                        </div>
                        {oldTab === 'upload' ? (
                          <div>
                            <input type="file" id="old-file-input" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }}
                              onChange={e => { const f = e.target.files[0]; if (f) { setOldFile(f); toast.success(`Old: ${f.name}`) } }} />
                            <label htmlFor="old-file-input" style={{
                              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                              height: 150, borderRadius: 10, border: '2px dashed rgba(0,212,170,0.3)',
                              background: 'rgba(0,212,170,0.04)', cursor: 'pointer', transition: 'all 0.2s',
                            }}
                              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(0,212,170,0.6)'}
                              onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(0,212,170,0.3)'}>
                              {oldFile ? (
                                <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '1.5rem', marginBottom: 6 }}>✅</div>
                                  <div style={{ fontSize: '0.8rem', color: 'var(--teal)', fontWeight: 600, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{oldFile.name}</div>
                                  <div style={{ fontSize: '0.68rem', color: 'var(--gray)', marginTop: 4 }}>Click to change</div>
                                </div>
                              ) : (
                                <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '2rem', marginBottom: 8 }}>📂</div>
                                  <div style={{ fontSize: '0.82rem', color: 'var(--gray)' }}>Drop old report here</div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--gray)', marginTop: 4 }}>PDF, JPG, PNG • Max 10MB</div>
                                </div>
                              )}
                            </label>
                          </div>
                        ) : (
                          <textarea className="input-glass" value={oldReportText} onChange={e => setOldReportText(e.target.value)}
                            placeholder="Paste old report values here...\nHemoglobin: 9.2\nBlood Sugar: 126" style={{ height: 150, resize: 'vertical', width: '100%' }} />
                        )}
                      </div>

                      {/* NEW REPORT CARD */}
                      <div style={{ flex: '1 1 300px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, padding: 18 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                          <span style={{ fontSize: '1.1rem' }}>📄</span>
                          <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--gray-light)' }}>New Report</span>
                        </div>
                        {/* Mini tab switch */}
                        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                          {['upload', 'text'].map(t => (
                            <button key={t} onClick={() => setNewTab(t)}
                              style={{
                                flex: 1, padding: '7px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                                background: newTab === t ? 'rgba(0,212,170,0.15)' : 'rgba(255,255,255,0.05)',
                                color: newTab === t ? 'var(--teal)' : 'var(--gray)',
                                fontSize: '0.78rem', fontWeight: newTab === t ? 700 : 400, transition: 'all 0.15s',
                              }}>
                              {t === 'upload' ? '📤 Upload' : '✍️ Type'}
                            </button>
                          ))}
                        </div>
                        {newTab === 'upload' ? (
                          <div>
                            <input type="file" id="new-file-input" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }}
                              onChange={e => { const f = e.target.files[0]; if (f) { setNewFile(f); toast.success(`New: ${f.name}`) } }} />
                            <label htmlFor="new-file-input" style={{
                              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                              height: 150, borderRadius: 10, border: '2px dashed rgba(0,212,170,0.3)',
                              background: 'rgba(0,212,170,0.04)', cursor: 'pointer', transition: 'all 0.2s',
                            }}
                              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(0,212,170,0.6)'}
                              onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(0,212,170,0.3)'}>
                              {newFile ? (
                                <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '1.5rem', marginBottom: 6 }}>✅</div>
                                  <div style={{ fontSize: '0.8rem', color: 'var(--teal)', fontWeight: 600, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{newFile.name}</div>
                                  <div style={{ fontSize: '0.68rem', color: 'var(--gray)', marginTop: 4 }}>Click to change</div>
                                </div>
                              ) : (
                                <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '2rem', marginBottom: 8 }}>📂</div>
                                  <div style={{ fontSize: '0.82rem', color: 'var(--gray)' }}>Drop new report here</div>
                                  <div style={{ fontSize: '0.7rem', color: 'var(--gray)', marginTop: 4 }}>PDF, JPG, PNG • Max 10MB</div>
                                </div>
                              )}
                            </label>
                          </div>
                        ) : (
                          <textarea className="input-glass" value={newReportText} onChange={e => setNewReportText(e.target.value)}
                            placeholder="Paste new report values here...\nHemoglobin: 11.5\nBlood Sugar: 108" style={{ height: 150, resize: 'vertical', width: '100%' }} />
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="tab-switch" style={{ marginBottom: 20, width: '100%', display: 'flex' }}>
                      <button className={`tab-btn ${uploadMode === 'upload' ? 'active' : ''}`} onClick={() => setUploadMode('upload')}>
                        📤 Upload File
                      </button>
                      <button className={`tab-btn ${uploadMode === 'camera' ? 'active' : ''}`} onClick={() => setUploadMode('camera')}>
                        📷 Camera
                      </button>
                      <button className={`tab-btn ${uploadMode === 'text' ? 'active' : ''}`} onClick={() => setUploadMode('text')}>
                        ✍️ Type Text
                      </button>
                    </div>

                    {uploadMode === 'upload' && (
                      <div className="dropzone"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault()
                          const droppedFile = e.dataTransfer.files[0]
                          if (droppedFile) handleFileChange({target: {files: [droppedFile]}})
                        }}>
                        <input type="file" id="file-upload" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} style={{display: 'none'}} />
                        <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'block', width: '100%', height: '100%' }}>
                          {file ? (
                            <div className="file-selected" style={{ color: 'var(--gray-light)' }}>
                              ✅ {file.name}
                              {preview && (
                                <img src={preview} alt="Preview" className="report-preview" style={{ display: 'block', margin: '16px auto', maxWidth: '100%', maxHeight: '200px', borderRadius: '8px' }} />
                              )}
                            </div>
                          ) : (
                            <div className="upload-prompt" style={{ color: 'var(--gray)' }}>
                              <span className="upload-icon" style={{ fontSize: '2rem', display: 'block', marginBottom: '10px' }}>📄</span>
                              <p>Drag & drop your report here</p>
                              <p>or click to browse</p>
                              <small className="text-muted">PDF, JPG, PNG • Max 10MB</small>
                            </div>
                          )}
                        </label>
                      </div>
                    )}

                    {uploadMode === 'camera' && (
                      <div className="camera-section" style={{ textAlign: 'center', marginBottom: 20 }}>
                        <input type="file" accept="image/*" capture="environment" onChange={handleFileChange} id="camera-input" style={{display: 'none'}} />
                        <label htmlFor="camera-input" className="camera-button" style={{ display: 'inline-block', background: '#0066CC', color: 'white', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: 600 }}>
                          📷 Take Photo of Report
                        </label>
                        {preview && (
                          <img src={preview} alt="Captured" className="report-preview" style={{ display: 'block', margin: '16px auto', maxWidth: '100%', maxHeight: '200px', borderRadius: '8px' }} />
                        )}
                      </div>
                    )}

                    {uploadMode === 'text' && (
                      <textarea className="input-glass" value={text} onChange={(e) => setText(e.target.value)}
                        placeholder="Paste your report values here...
Example:
Hemoglobin: 9.2 g/dL
Blood Sugar: 126 mg/dL
Creatinine: 1.1 mg/dL
Cholesterol: 218 mg/dL"
                        style={{ height: 220, resize: 'vertical', lineHeight: 1.7, marginBottom: 16, width: '100%' }} />
                    )}
                  </>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn-primary" onClick={analyze}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 28px', fontSize: '0.95rem' }}>
                    {activeTab === 'compare' ? '🔍 Compare Reports' : 'Analyze Report'} <ChevronRight size={18} />
                  </button>
                </div>
              </div>

              <div className="disclaimer">
                ⚠️ MediScan AI does not store your medical data. All analysis happens in-session and is not retained on our servers.
              </div>
            </motion.div>
          )}

          {/* Step 1 — Processing */}
          {step === 1 && (
            <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ marginBottom: 24 }}>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  style={{ width: 64, height: 64, borderRadius: '50%', border: '3px solid rgba(0,212,170,0.2)', borderTopColor: 'var(--teal)', margin: '0 auto 20px' }} />
                <h3 className="font-head" style={{ fontSize: '1.2rem', marginBottom: 8 }}>Analyzing Your Report</h3>
                <p className="text-muted">AI is reading values, cross-checking clinical ranges, identifying patterns...</p>
              </div>
              {[
                'Reading lab parameters...', 'Cross-referencing clinical guidelines...', 'Generating plain-language explanation...',
                'Checking for urgent values...', 'Building recommendations...',
              ].map((t, i) => (
                <motion.p key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.5 }}
                  style={{ fontSize: '0.82rem', color: 'var(--gray)', marginBottom: 8 }}>
                  <span style={{ color: 'var(--teal)' }}>✓</span> {t}
                </motion.p>
              ))}
            </motion.div>
          )}

          {/* Steps 2+ — Results */}
          {step >= 2 && result && (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {activeTab === 'compare' ? (
                <div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderRadius: 12, marginBottom: 20,
                    background: 'rgba(0,212,170,0.1)', border: '1px solid rgba(0,212,170,0.3)',
                  }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span className="font-head" style={{ color: 'var(--teal)', fontSize: '1.2rem' }}>
                        {result.summary?.overall_trend === 'Improving' ? '📈 Health Improving!' : 
                         result.summary?.overall_trend === 'Declining' ? '📉 Needs Attention' : '✅ Stable Health'}
                      </span>
                      <span className="text-muted" style={{ fontSize: '0.9rem' }}>
                        Score: {result.health_score?.old_score} → {result.health_score?.new_score} ({result.health_score?.change > 0 ? '+' + result.health_score?.change : result.health_score?.change} points)
                      </span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--gray-light)', marginTop: 4 }}>
                        "{result.summary?.overall_message || result.health_score?.message}"
                      </span>
                    </div>
                    <button className="btn-ghost btn-sm" onClick={() => { setStep(0); setResult(null); setOldReportText(''); setNewReportText(''); setOldFile(null); setNewFile(null); setOldTab('upload'); setNewTab('upload'); }}
                      style={{ marginLeft: 'auto' }}>
                      New Comparison
                    </button>
                  </div>

                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <h3 className="font-head" style={{ fontSize: '1.1rem', marginBottom: 16 }}>📊 Parameter Comparison</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: 'var(--gray)' }}>
                            <th style={{ padding: '12px 8px' }}>Parameter</th>
                            <th style={{ padding: '12px 8px' }}>Old</th>
                            <th style={{ padding: '12px 8px' }}>New</th>
                            <th style={{ padding: '12px 8px' }}>Change</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.parameters?.map((p, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                              <td style={{ padding: '12px 8px', color: 'var(--gray-light)' }}>{p.name}</td>
                              <td style={{ padding: '12px 8px', color: p.status_old === 'Normal' ? '#00E676' : p.status_old === 'Borderline' ? '#FFB74D' : '#FF3B4E' }}>{p.old_value} {p.status_old === 'Normal' ? '🟢' : p.status_old === 'Borderline' ? '🟡' : '🔴'}</td>
                              <td style={{ padding: '12px 8px', color: p.status_new === 'Normal' ? '#00E676' : p.status_new === 'Borderline' ? '#FFB74D' : '#FF3B4E' }}>{p.new_value} {p.status_new === 'Normal' ? '🟢' : p.status_new === 'Borderline' ? '🟡' : '🔴'}</td>
                              <td style={{ padding: '12px 8px', color: p.trend === 'improving' ? '#00E676' : p.trend === 'worsening' ? '#FF3B4E' : '#2196F3', fontWeight: 'bold' }}>
                                {p.change_percent} {p.trend === 'improving' ? '↑' : p.trend === 'worsening' ? '↓' : '→'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>
                    <div className="glass" style={{ padding: 20, borderTop: '3px solid #00E676' }}>
                      <h4 className="font-head" style={{ color: '#00E676', marginBottom: 12 }}>✅ Jo Better Hua</h4>
                      {result.improvements?.map((imp, i) => (
                        <div key={i} style={{ marginBottom: 8, fontSize: '0.85rem' }}>
                          {imp.emoji} <strong>{imp.parameter}</strong> — {imp.message}
                        </div>
                      ))}
                    </div>
                    <div className="glass" style={{ padding: 20, borderTop: '3px solid #FF3B4E' }}>
                      <h4 className="font-head" style={{ color: '#FF3B4E', marginBottom: 12 }}>⚠️ Jo Worse Hua</h4>
                      {result.worsenings?.map((w, i) => (
                        <div key={i} style={{ marginBottom: 8, fontSize: '0.85rem' }}>
                          {w.emoji} <strong>{w.parameter}</strong> — {w.message}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
                    <h4 className="font-head" style={{ fontSize: '1rem', marginBottom: 12 }}>👨‍⚕️ Doctor Recommendations</h4>
                    <ul style={{ paddingLeft: 20, margin: 0, fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.8 }}>
                      {result.doctor_recommendations?.map((rec, i) => (
                        <li key={i} style={{ marginBottom: 6 }}>{rec}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="glass" style={{ padding: 20, borderLeft: '4px solid var(--teal)' }}>
                    <h4 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 8 }}>📅 Next Steps</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>Checkup in: <strong>{result.next_checkup?.recommended_in}</strong></p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>Tests: {result.next_checkup?.tests_to_repeat?.join(', ')}</p>
                  </div>

                </div>
              ) : (
                <>
              {/* Urgency Banner */}
              <div style={{
                display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 16px', borderRadius: 10, marginBottom: 16,
                background: 'rgba(255,183,77,0.08)', border: '1px solid rgba(255,183,77,0.3)',
              }}>
                <span style={{ fontSize: '1rem', flexShrink: 0 }}>⚠️</span>
                <p style={{ fontSize: '0.75rem', color: '#FFB74D', lineHeight: 1.5, margin: 0 }}>
                  <strong>Not a medical device.</strong> This is AI-generated information for reference only.
                  It is not a substitute for professional medical diagnosis, advice, or treatment.
                  Always consult a qualified, licensed doctor before making health decisions.
                </p>
              </div>

              {/* Urgency Banner */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderRadius: 12, marginBottom: 20,
                background: urgency?.bg, border: `1px solid ${urgency?.color}40`,
              }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span className="font-head" style={{ color: urgency?.color, fontSize: '0.88rem' }}>{urgency?.text}</span>
                  <span className="text-muted" style={{ fontSize: '0.78rem' }}>{result.report_type} • Health Score: {result.health_score}/100</span>
                </div>
                <button className="btn-ghost btn-sm" onClick={() => { setStep(0); setResult(null); setText(''); setFile(null) }}
                  style={{ marginLeft: 'auto' }}>
                  New Analysis
                </button>
              </div>

              <div className="report-results-grid" style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 20 }}>
                {/* Section Nav */}
                <div className="report-section-nav" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {[
                    ['summary', BookOpen, 'Summary'],
                    ['abnormal', AlertTriangle, 'Abnormal Values'],
                    ['diagnoses', Stethoscope, 'Diagnoses'],
                    ['medicines', Pill, 'Medicines'],
                    ['lifestyle', TrendingUp, 'Lifestyle'],
                  ].map(([key, Icon, label]) => (
                    <button key={key} onClick={() => {
                      setActiveSection(key)
                      // Auto-advance step indicator to 'Details' for non-summary sections
                      if (key !== 'summary') setStep(3)
                      else setStep(2)
                    }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px',
                        borderRadius: 9, background: activeSection === key ? 'rgba(0,212,170,0.12)' : 'transparent',
                        border: `1px solid ${activeSection === key ? 'rgba(0,212,170,0.35)' : 'transparent'}`,
                        cursor: 'pointer', textAlign: 'left', width: '100%',
                      }}>
                      <Icon size={14} style={{ color: activeSection === key ? 'var(--teal)' : 'var(--gray)', flexShrink: 0 }} />
                      <span style={{ fontSize: '0.78rem', color: activeSection === key ? 'var(--teal)' : 'var(--gray)' }}>{label}</span>
                    </button>
                  ))}
                </div>

                {/* Section Content */}
                <AnimatePresence mode="wait">
                  <motion.div key={activeSection} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>

                    {activeSection === 'summary' && (
                      <div>
                        <div className="glass" style={{ padding: 24, marginBottom: 16 }}>
                          <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 12 }}>📋 Report Summary</h3>
                          <p style={{ fontSize: '0.88rem', lineHeight: 1.8, color: 'var(--gray-light)', marginBottom: 16 }}>{result.report_summary}</p>
                          <div style={{ paddingTop: 14, borderTop: '1px solid var(--glass-border)' }}>
                            <h4 className="font-head" style={{ fontSize: '0.82rem', marginBottom: 10, color: 'var(--teal)' }}>📖 Explained Simply</h4>
                            <p style={{ fontSize: '0.85rem', lineHeight: 1.8, color: 'var(--gray)', fontStyle: 'italic' }}>{result.story_explanation}</p>
                          </div>
                        </div>
                        {result.follow_up && (
                          <div className="glass" style={{ padding: 16, borderLeft: '3px solid var(--teal)' }}>
                            <span className="font-head" style={{ fontSize: '0.82rem', color: 'var(--teal)' }}>Follow-up: </span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>{result.follow_up}</span>
                          </div>
                        )}
                        {result.specialist_referral && (
                          <div className="glass" style={{ padding: 16, marginTop: 12, borderLeft: '3px solid #FFB74D' }}>
                            <span className="font-head" style={{ fontSize: '0.82rem', color: '#FFB74D' }}>See: </span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>{result.specialist_referral}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {activeSection === 'abnormal' && (
                      <div style={{ display: 'grid', gap: 12 }}>
                        {result.abnormal_values?.length === 0 && (
                          <div className="glass" style={{ padding: 24, textAlign: 'center' }}>
                            <CheckCircle size={36} style={{ color: '#00E676', marginBottom: 12 }} />
                            <p className="font-head" style={{ color: '#00E676' }}>All values within normal range!</p>
                          </div>
                        )}
                        {result.abnormal_values?.map((v, i) => {
                          const color = SEVERITY_COLOR[v.severity] || '#FFB74D'
                          return (
                            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                              className="glass" style={{ padding: 18, borderLeft: `3px solid ${color}` }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                                <div>
                                  <span className="font-head" style={{ fontSize: '0.92rem' }}>{v.parameter}</span>
                                  <span className={`badge badge-${v.severity === 'normal' ? 'normal' : v.severity === 'borderline' ? 'moderate' : 'critical'}`} style={{ marginLeft: 8 }}>{v.severity?.toUpperCase()}</span>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div className="font-mono" style={{ color, fontSize: '1rem', fontWeight: 700 }}>{v.value}</div>
                                  <div className="text-muted" style={{ fontSize: '0.65rem' }}>Normal: {v.normal_range}</div>
                                </div>
                              </div>
                              <p style={{ fontSize: '0.83rem', color: 'var(--gray)', lineHeight: 1.5 }}>{v.explanation}</p>
                            </motion.div>
                          )
                        })}
                      </div>
                    )}

                    {activeSection === 'diagnoses' && (
                      <div style={{ display: 'grid', gap: 12 }}>
                        {result.diagnoses?.map((d, i) => (
                          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                            className="glass" style={{ padding: 18 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                              <div>
                                <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 2 }}>{d.condition}</h3>
                                <span className="font-mono text-muted" style={{ fontSize: '0.7rem' }}>ICD-10: {d.icd10}</span>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div className="font-head" style={{ fontSize: '1.2rem', color: d.probability > 80 ? '#FF3B4E' : '#FFB74D' }}>{d.probability}%</div>
                                <div className="text-muted" style={{ fontSize: '0.65rem' }}>confidence</div>
                              </div>
                            </div>
                            <div className="prob-bar" style={{ marginBottom: 10 }}>
                              <motion.div className="prob-bar-fill" initial={{ width: 0 }} animate={{ width: `${d.probability}%` }} transition={{ delay: 0.3, duration: 0.8 }} />
                            </div>
                            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                              {d.matching_symptoms?.length > 0 && (
                                <div>
                                  <p className="text-muted" style={{ fontSize: '0.65rem', marginBottom: 4 }}>MATCHING</p>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {d.matching_symptoms.map((s, j) => <span key={j} className="badge badge-normal" style={{ fontSize: '0.65rem' }}>✓ {s}</span>)}
                                  </div>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {activeSection === 'medicines' && (
                      <div style={{ display: 'grid', gap: 12 }}>
                        {result.medicines?.map((m, i) => (
                          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                            className="glass" style={{ padding: 18 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                                  <span className="font-head" style={{ fontSize: '0.92rem' }}>💊 {m.name}</span>
                                  <span className={`badge ${m.is_otc ? 'badge-normal' : 'badge-info'}`} style={{ fontSize: '0.62rem' }}>{m.is_otc ? 'OTC' : 'Rx'}</span>
                                </div>
                                <span className="text-muted" style={{ fontSize: '0.72rem' }}>Generic: {m.generic}</span>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div className="font-mono" style={{ color: 'var(--teal)', fontSize: '0.88rem' }}>{m.dosage}</div>
                                <div className="text-muted" style={{ fontSize: '0.68rem' }}>{m.frequency} · {m.duration}</div>
                              </div>
                            </div>
                            {m.mechanism && (
                              <p style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 8, lineHeight: 1.5 }}>{m.mechanism}</p>
                            )}
                            {m.indian_brands?.length > 0 && (
                              <p style={{ fontSize: '0.78rem', color: 'var(--gray)' }}>
                                <span className="text-muted">Indian brands: </span>
                                <span style={{ color: 'var(--teal)' }}>{m.indian_brands.join(', ')}</span>
                              </p>
                            )}
                          </motion.div>
                        ))}
                        <div className="disclaimer">⚠️ Do not start or stop medicines without doctor's prescription.</div>
                      </div>
                    )}

                    {activeSection === 'lifestyle' && (
                      <div className="glass" style={{ padding: 24 }}>
                        <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 16 }}>🌱 Lifestyle Recommendations</h3>
                        {result.lifestyle_advice?.map((tip, i) => (
                          <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                            style={{ display: 'flex', gap: 12, marginBottom: 12, padding: '10px 14px', borderRadius: 10, background: 'rgba(0,230,118,0.06)', border: '1px solid rgba(0,230,118,0.15)' }}>
                            <CheckCircle size={16} style={{ color: '#00E676', flexShrink: 0, marginTop: 2 }} />
                            <span style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{tip}</span>
                          </motion.div>
                        ))}
                        {result.disclaimer && (
                          <div className="disclaimer" style={{ marginTop: 16 }}>{result.disclaimer}</div>
                        )}
                      </div>
                    )}

                  </motion.div>
                </AnimatePresence>
              </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AppLayout>
  )
}
