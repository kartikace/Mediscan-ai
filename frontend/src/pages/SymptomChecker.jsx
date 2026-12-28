import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { symptomChat, assessSymptoms } from '../lib/api'
import { Send, AlertTriangle, CheckCircle, MessageCircle, Loader, Zap, RotateCcw, User, Bot, Phone, Heart } from 'lucide-react'
import toast from 'react-hot-toast'

const QUICK_PROMPTS_HINGLISH = [
  'Mujhe sir mein dard hai',
  'Chest mein halka dard ho raha hai',
  'Bukhar aur badan dard hai',
  'Pet mein bahut dard ho raha hai',
  'Bahut thakan aur chakkar aa rahe hain',
  'Gala kharab hai aur khansi',
]

const URGENCY_CONFIG = {
  EMERGENCY: { color: '#D93025', bg: 'rgba(217,48,37,0.1)', label: '🚨 Emergency — Call 108 Now', pulse: true },
  URGENT:    { color: '#D93025', bg: 'rgba(217,48,37,0.08)', label: '⚠️ Urgent — See Doctor Today' },
  SOON:      { color: '#E67E00', bg: 'rgba(230,126,0,0.08)', label: '📅 See Doctor Within 3 Days' },
  ROUTINE:   { color: '#1B8A4A', bg: 'rgba(27,138,74,0.08)', label: '✅ Routine — Monitor at Home' },
  // lowercase aliases (backend may return either)
  emergency: { color: '#D93025', bg: 'rgba(217,48,37,0.1)', label: '🚨 Emergency — Call 108 Now', pulse: true },
  urgent:    { color: '#D93025', bg: 'rgba(217,48,37,0.08)', label: '⚠️ Urgent — See Doctor Today' },
  soon:      { color: '#E67E00', bg: 'rgba(230,126,0,0.08)', label: '📅 See Doctor Within 3 Days' },
  routine:   { color: '#1B8A4A', bg: 'rgba(27,138,74,0.08)', label: '✅ Routine — Monitor at Home' },
}

// ── Urgency ranking — returns the single highest level ──────────────────────
const URGENCY_RANK = { routine: 0, ROUTINE: 0, soon: 1, SOON: 1, urgent: 2, URGENT: 2, emergency: 3, EMERGENCY: 3 }
function resolveHighestUrgency(diagnoses = [], topUrgency = 'routine') {
  const sevMap = { mild: 'routine', moderate: 'soon', severe: 'urgent', critical: 'emergency' }
  let best = URGENCY_RANK[topUrgency] ?? 0
  for (const d of diagnoses) {
    const rank = URGENCY_RANK[sevMap[d.severity]] ?? 0
    if (rank > best) best = rank
  }
  return ['routine', 'soon', 'urgent', 'emergency'][best]
}

// ── Strip raw JSON code fences from AI text before displaying ────────────────
function stripJsonBlocks(text = '') {
  // Remove ```json ... ``` blocks entirely
  return text.replace(/```json[\s\S]*?```/g, '').replace(/```[\s\S]*?```/g, '').trim()
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 16 }}>
      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,102,204,0.08)', border: '1px solid rgba(0,102,204,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Bot size={14} style={{ color: 'var(--teal)' }} />
      </div>
      <div style={{ padding: '12px 18px', borderRadius: '16px 16px 16px 4px', background: '#F8FAFC', border: '1px solid rgba(0,102,204,0.1)', display: 'flex', gap: 5, alignItems: 'center' }}>
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  )
}

function EmergencyBanner({ data }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
      style={{ padding: 20, borderRadius: 16, background: 'rgba(217,48,37,0.1)', border: '1px solid rgba(217,48,37,0.4)', marginBottom: 16, boxShadow: '0 4px 20px rgba(217,48,37,0.15)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div className="emergency-pulse" style={{ width: 12, height: 12, borderRadius: '50%', background: '#D93025' }} />
        <h3 className="font-head" style={{ color: '#D93025', fontSize: '1.1rem', fontWeight: 800 }}>🚨 {data.message}</h3>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {Object.entries(data.emergency_numbers || {}).map(([key, num]) => (
          <a key={key} href={`tel:${num}`} style={{ textDecoration: 'none' }}>
            <button style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 10, background: '#D93025', border: 'none', color: 'white', fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', minHeight: 44 }}>
              <Phone size={16} /> {key.toUpperCase()}: {num}
            </button>
          </a>
        ))}
      </div>
      {data.first_aid && (
        <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(217,48,37,0.05)', border: '1px solid rgba(217,48,37,0.15)' }}>
          <p className="font-head" style={{ fontSize: '0.82rem', color: '#D93025', marginBottom: 8, fontWeight: 700 }}>FIRST AID STEPS:</p>
          {data.first_aid.map((step, i) => (
            <p key={i} style={{ fontSize: '0.82rem', color: 'var(--gray-light)', marginBottom: 4, lineHeight: 1.5 }}>• {step}</p>
          ))}
        </div>
      )}
    </motion.div>
  )
}

function CrisisBanner({ data }) {
  return (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
      style={{ padding: 24, borderRadius: 16, background: 'linear-gradient(135deg, rgba(123,97,255,0.15), rgba(0,180,216,0.15))', border: '1px solid rgba(123,97,255,0.3)', marginBottom: 16, boxShadow: '0 8px 32px rgba(123,97,255,0.1)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(123,97,255,0.2)' }}>
          <Heart size={20} style={{ color: '#7B61FF' }} />
        </div>
        <div>
          <h3 className="font-head" style={{ color: '#7B61FF', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>You are not alone. Help is here.</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', margin: 0 }}>{data.message}</p>
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 16 }}>
        {data.helplines?.map((h, i) => (
          <a key={i} href={`tel:${h.number.replace(/\D/g,'')}`} style={{ textDecoration: 'none' }}>
            <div className="glass glass-hover" style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(123,97,255,0.2)', height: '100%' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--teal)', marginBottom: 2 }}>{h.name}</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#7B61FF', marginBottom: 4 }}>{h.number}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--gray)', opacity: 0.8 }}>{h.desc}</div>
            </div>
          </a>
        ))}
      </div>
      
      <div style={{ fontSize: '0.82rem', color: '#7B61FF', fontWeight: 600, textAlign: 'center', padding: '8px', background: 'rgba(255,255,255,0.5)', borderRadius: 8 }}>
        {data.recommendation}
      </div>
    </motion.div>
  )
}

function AssessmentCard({ text }) {
  // Extract JSON from AI response
  let assessment = null
  try {
    const fenceMatch = text.match(/```json\s*([\s\S]*?)```/)
    const inlineMatch = text.match(/\{[\s\S]*"type"\s*:\s*"assessment"[\s\S]*\}/)
    const jsonStr = fenceMatch ? fenceMatch[1] : inlineMatch ? inlineMatch[0] : null
    if (jsonStr) assessment = JSON.parse(jsonStr)
  } catch { /* not a structured assessment */ }

  if (!assessment) return null

  // BUG 2 FIX: always resolve to a single highest urgency
  const highestUrgency = resolveHighestUrgency(assessment.diagnoses, assessment.urgency)
  const urgencyCfg = URGENCY_CONFIG[highestUrgency] || URGENCY_CONFIG.routine

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      style={{ marginTop: 12, borderRadius: 14, overflow: 'hidden', border: `1px solid ${urgencyCfg.color}30` }}>
      {/* Single urgency banner */}
      <div style={{ padding: '12px 16px', background: urgencyCfg.bg, borderBottom: `1px solid ${urgencyCfg.color}30`, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="font-head" style={{ color: urgencyCfg.color, fontSize: '0.88rem' }}>{urgencyCfg.label}</span>
      </div>

      <div style={{ padding: 16 }}>
        {/* Diagnoses */}
        {assessment.diagnoses?.map((d, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{d.condition}</span>
              <span className="font-mono" style={{ fontSize: '0.8rem', color: urgencyCfg.color }}>{d.probability}%</span>
            </div>
            <div className="prob-bar"><div className="prob-bar-fill" style={{ width: `${d.probability}%` }} /></div>
          </div>
        ))}

        {/* Next action */}
        {assessment.next_action && (
          <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(0,102,204,0.04)', borderLeft: '3px solid var(--teal)', marginTop: 10 }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--teal)', fontWeight: 600, marginBottom: 4 }}>Aage kya karein:</p>
            <p style={{ fontSize: '0.82rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{assessment.next_action}</p>
          </div>
        )}

        {/* Home remedies — only show for non-emergency */}
        {['routine', 'ROUTINE', 'soon', 'SOON'].includes(highestUrgency) && assessment.home_remedies?.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <p style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 6, color: '#1B8A4A' }}>🏠 Ghar par kar sakte hain:</p>
            {assessment.home_remedies.map((r, i) => (
              <p key={i} style={{ fontSize: '0.78rem', color: 'var(--gray)', marginBottom: 3 }}>• {r}</p>
            ))}
          </div>
        )}

        {/* Specialist */}
        {assessment.specialist && (
          <p style={{ fontSize: '0.78rem', color: 'var(--gray)', marginTop: 8 }}>
            👨‍⚕️ Specialist: <strong style={{ color: 'var(--teal)' }}>{assessment.specialist}</strong>
          </p>
        )}
      </div>
    </motion.div>
  )
}

export default function SymptomChecker() {
  const [mode, setMode] = useState('chat')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Namaste! 🩺 Main MediScan AI hoon, aapka medical assistant.\n\nBataiye kya takleef hai? Apne symptoms naturally describe karein — jaise aap doctor ko batate hain.\n\nAap Hindi, English ya Hinglish mein baat kar sakte hain.",
    }
  ])
  const [input, setInput] = useState('')
  const [selectedSymptoms, setSelectedSymptoms] = useState([])
  const [severity, setSeverity] = useState(5)
  const [duration, setDuration] = useState('')
  const [loading, setLoading] = useState(false)
  const [assessment, setAssessment] = useState(null)
  const [streaming, setStreaming] = useState(false)
  const [emergencyData, setEmergencyData] = useState(null)
  const [crisisData, setCrisisData] = useState(null)
  // BUG 3 FIX: track conversation stage to trigger assessment after follow-up
  const [conversationStage, setConversationStage] = useState('gathering')
  const chatEndRef = useRef(null)

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async (overrideMsg) => {
    const msg = overrideMsg || input
    if (!msg.trim()) return

    const userMsg = { role: 'user', content: msg }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')
    setStreaming(true)
    setEmergencyData(null)

    // BUG 3 FIX: advance stage after 4 total turns (2 user + 2 AI roughly)
    const userTurns = updatedMessages.filter(m => m.role === 'user').length
    const stage = userTurns >= 2 ? 'assessing' : 'gathering'
    setConversationStage(stage)

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }))
      const aiMsg = { role: 'assistant', content: '' }
      setMessages(prev => [...prev, aiMsg])

      let fullText = ''

      await symptomChat(msg, history, (chunk) => {
        // Handle structured JSON responses (emergency / crisis)
        try {
          const parsed = typeof chunk === 'object' ? chunk : null
          if (parsed) {
            if (parsed.type === 'emergency') { setEmergencyData(parsed); return }
            if (parsed.type === 'crisis')    { setCrisisData(parsed);    return }
          }
        } catch {}

        fullText += chunk

        // BUG 1 FIX: strip raw JSON fences before displaying in bubble
        const displayText = stripJsonBlocks(fullText)

        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1] = { ...aiMsg, content: displayText, rawContent: fullText }
          return updated
        })
      }, stage)
    } catch (err) {
      // Handle emergency/crisis returned as non-streamed JSON error
      try {
        const data = JSON.parse(err.message)
        if (data.type === 'emergency') { setEmergencyData(data); return }
        if (data.type === 'crisis')    { setCrisisData(data);    return }
      } catch {}

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Maaf kijiye, AI se connect karne mein problem ho rahi hai. 🙏\n\nPlease dobara try karein ya Quick Assessment tab use karein. Agar aapko serious pain hai toh doctor se milein — delay mat karein."
      }])
    } finally {
      setStreaming(false)
    }
  }

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms(prev =>
      prev.includes(symptom) ? prev.filter(s => s !== symptom) : [...prev, symptom]
    )
  }

  const quickAssess = async () => {
    if (selectedSymptoms.length === 0) { toast.error('Select at least one symptom'); return }
    setLoading(true)
    setAssessment(null)
    const message = `Symptoms: ${selectedSymptoms.join(', ')}. Severity: ${severity}/10. Duration: ${duration || 'not specified'}.`
    try {
      const data = await assessSymptoms(message, [])
      setAssessment(data)
    } catch {
      toast.error('AI Assessment failed. Please try the chat mode or check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: "Namaste! 🩺 Main MediScan AI hoon.\n\nBataiye kya takleef hai? Apne symptoms describe karein.",
    }])
    setEmergencyData(null)
    setCrisisData(null)
    setAssessment(null)
    setConversationStage('gathering')
  }

  // BUG 2 FIX: always pick single highest urgency for Quick Assessment tab
  const resolvedUrgency = assessment ? resolveHighestUrgency(assessment.diagnoses, assessment.urgency) : null
  const urgencyCfg = resolvedUrgency ? (URGENCY_CONFIG[resolvedUrgency] || URGENCY_CONFIG.routine) : null

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
              <span className="gradient-text">Symptom Checker</span>
            </h1>
            <p className="text-muted">AI Doctor se baat karein • Hinglish supported • Smart diagnosis</p>
          </div>
        </div>

        <div className="tab-switch" style={{ marginBottom: 20 }}>
          <button className={`tab-btn ${mode === 'chat' ? 'active' : ''}`} onClick={() => setMode('chat')}>
            <MessageCircle size={13} style={{ display: 'inline', marginRight: 5 }} />AI Chat
          </button>
          <button className={`tab-btn ${mode === 'quick' ? 'active' : ''}`} onClick={() => setMode('quick')}>
            <Zap size={13} style={{ display: 'inline', marginRight: 5 }} />Quick Assessment
          </button>
        </div>

        <AnimatePresence mode="wait">

          {/* ── CHAT MODE ── */}
          {mode === 'chat' && (
            <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              
              {/* Emergency or Crisis banners if triggered */}
              {emergencyData && <EmergencyBanner data={emergencyData} />}
              {crisisData && <CrisisBanner data={crisisData} />}

              <div className="glass chat-container" style={{ height: 480, display: 'flex', flexDirection: 'column' }}>
                {/* Messages area */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px 20px 10px' }}>
                  {messages.map((msg, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      style={{
                        display: 'flex', gap: 10, marginBottom: 16,
                        justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      }}>
                      {msg.role === 'assistant' && (
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,102,204,0.08)', border: '1px solid rgba(0,102,204,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                          <Bot size={14} style={{ color: 'var(--teal)' }} />
                        </div>
                      )}
                      <div style={{
                        maxWidth: '75%', padding: '12px 16px', borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        background: msg.role === 'user' ? 'rgba(0,102,204,0.08)' : '#F8FAFC',
                        border: `1px solid ${msg.role === 'user' ? 'rgba(0,102,204,0.2)' : 'rgba(0,102,204,0.1)'}`,
                      }}>
                        {msg.content && (
                          <p style={{ fontSize: '0.88rem', lineHeight: 1.7, color: msg.role === 'user' ? 'var(--teal)' : 'var(--gray-light)', whiteSpace: 'pre-wrap' }}>
                            {msg.content}
                            {streaming && i === messages.length - 1 && msg.role === 'assistant' && (
                              <span style={{ display: 'inline-block', width: 6, height: 14, background: 'var(--teal)', marginLeft: 3, animation: 'blink 1s step-end infinite' }} />
                            )}
                          </p>
                        )}
                        {/* Try to render assessment card from AI response */}
                        {msg.role === 'assistant' && !streaming && <AssessmentCard text={msg.rawContent || msg.content} />}
                      </div>
                      {msg.role === 'user' && (
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,102,204,0.06)', border: '1px solid rgba(0,102,204,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                          <User size={14} style={{ color: 'var(--teal)' }} />
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {streaming && messages[messages.length - 1]?.content === '' && <TypingIndicator />}
                  <div ref={chatEndRef} />
                </div>

                {/* Input bar */}
                <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(0,102,204,0.1)', display: 'flex', gap: 10 }}>
                  <input className="input-glass" value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                    placeholder="Apne symptoms batayein... (e.g. sir mein dard hai)"
                    style={{ flex: 1 }} disabled={streaming} />
                  <button className="btn-primary" onClick={() => sendMessage()} disabled={streaming || !input.trim()}
                    style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: 5, minHeight: 44 }}>
                    {streaming ? <Loader size={15} className="spin-fast" /> : <Send size={15} />}
                  </button>
                  <button onClick={clearChat}
                    style={{ background: 'transparent', border: '1px solid rgba(0,102,204,0.15)', borderRadius: 9, padding: '0 12px', cursor: 'pointer', color: 'var(--gray)', minHeight: 44 }}>
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>

              {/* Quick prompts */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {QUICK_PROMPTS_HINGLISH.map(p => (
                  <button key={p} className="chip" style={{ fontSize: '0.75rem' }} onClick={() => sendMessage(p)}>{p}</button>
                ))}
              </div>

              {/* Disclaimer */}
              <div className="disclaimer" style={{ marginTop: 16 }}>
                ⚠️ MediScan AI sirf health information deta hai. Serious symptoms mein hamesha licensed doctor se milein.
              </div>
            </motion.div>
          )}

          {/* ── QUICK ASSESSMENT MODE ── */}
          {mode === 'quick' && (
            <motion.div key="quick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="symptom-grid" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
                <div>
                  {/* Symptom chips */}
                  <div className="glass" style={{ padding: 20, marginBottom: 16 }}>
                    <h3 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 12 }}>Select Symptoms</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14, maxHeight: 200, overflowY: 'auto' }}>
                      {['fever', 'headache', 'cough', 'fatigue', 'nausea', 'stomach pain',
                        'chest pain', 'shortness of breath', 'back pain', 'joint pain',
                        'dizziness', 'sore throat', 'rash', 'vomiting', 'diarrhea',
                        'constipation', 'bloating', 'loss of appetite', 'weight loss', 'insomnia',
                        'anxiety', 'palpitations', 'swelling', 'urination issues'].map(s => (
                        <button key={s} onClick={() => toggleSymptom(s)}
                          className={`chip ${selectedSymptoms.includes(s) ? 'selected' : ''}`}
                          style={{ fontSize: '0.78rem' }}>
                          {selectedSymptoms.includes(s) && '✓ '}{s}
                        </button>
                      ))}
                    </div>

                    {selectedSymptoms.length > 0 && (
                      <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 8, background: 'rgba(0,102,204,0.04)', border: '1px solid rgba(0,102,204,0.15)' }}>
                        <p className="section-label" style={{ marginBottom: 6 }}>SELECTED ({selectedSymptoms.length})</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {selectedSymptoms.map(s => (
                            <span key={s} className="badge badge-normal" onClick={() => toggleSymptom(s)}
                              style={{ cursor: 'pointer', fontSize: '0.68rem' }}>
                              {s} ×
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                      <div>
                        <label className="section-label" style={{ display: 'block', marginBottom: 6 }}>SEVERITY ({severity}/10)</label>
                        <input type="range" min={1} max={10} value={severity}
                          onChange={e => setSeverity(Number(e.target.value))}
                          style={{ width: '100%', accentColor: severity >= 7 ? '#D93025' : severity >= 5 ? '#E67E00' : '#1B8A4A' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: 'var(--gray)' }}>
                          <span>Mild</span><span>Moderate</span><span>Severe</span>
                        </div>
                      </div>
                      <div>
                        <label className="section-label" style={{ display: 'block', marginBottom: 6 }}>DURATION</label>
                        <select className="input-glass" value={duration} onChange={e => setDuration(e.target.value)}>
                          <option value="">Not sure</option>
                          <option>A few hours</option>
                          <option>1-2 days</option>
                          <option>3-5 days</option>
                          <option>1-2 weeks</option>
                          <option>More than 2 weeks</option>
                          <option>Months/Chronic</option>
                        </select>
                      </div>
                    </div>

                    <button className="btn-primary" onClick={quickAssess} disabled={loading || selectedSymptoms.length === 0}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      {loading ? <><Loader size={15} className="spin-fast" /> Assessing...</> : <><Zap size={15} /> Get AI Assessment</>}
                    </button>
                  </div>

                  {/* Assessment Result */}
                  <AnimatePresence>
                    {assessment && (
                      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                        {/* Urgency */}
                        <div style={{
                          padding: '14px 18px', borderRadius: 12, marginBottom: 14,
                          background: urgencyCfg?.bg, border: `1px solid ${urgencyCfg?.color}40`,
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
                        }}>
                          <span className="font-head" style={{ color: urgencyCfg?.color }}>{urgencyCfg?.label}</span>
                          {assessment.health_score && (
                            <span className="font-mono" style={{ color: urgencyCfg?.color, fontSize: '0.85rem' }}>
                              Score: {assessment.health_score}/100
                            </span>
                          )}
                        </div>

                        {/* Next action */}
                        {assessment.next_action && (
                          <div className="glass" style={{ padding: 16, marginBottom: 12, borderLeft: '3px solid var(--teal)' }}>
                            <p className="font-head" style={{ fontSize: '0.82rem', color: 'var(--teal)', marginBottom: 4 }}>What to do:</p>
                            <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{assessment.next_action}</p>
                          </div>
                        )}

                        {/* Diagnoses */}
                        <div className="glass" style={{ padding: 20, marginBottom: 12 }}>
                          <h4 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 12 }}>Possible Diagnoses</h4>
                          {assessment.diagnoses?.map((d, i) => (
                            <div key={i} style={{ marginBottom: 12 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                <span style={{ fontSize: '0.85rem' }}>{d.condition}</span>
                                <span className="font-mono" style={{ color: d.probability > 70 ? '#D93025' : '#E67E00', fontSize: '0.82rem' }}>{d.probability}%</span>
                              </div>
                              <div className="prob-bar">
                                <motion.div className="prob-bar-fill" initial={{ width: 0 }} animate={{ width: `${d.probability}%` }} transition={{ delay: i * 0.1, duration: 0.6 }} />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Red flags */}
                        {assessment.red_flags?.length > 0 && (
                          <div className="glass" style={{ padding: 16, borderLeft: '3px solid #D93025' }}>
                            <p className="font-head" style={{ fontSize: '0.82rem', color: '#D93025', marginBottom: 8 }}>🚨 Seek Emergency Care If:</p>
                            {assessment.red_flags.map((f, i) => <p key={i} style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 4 }}>• {f}</p>)}
                          </div>
                        )}

                        <div className="disclaimer" style={{ marginTop: 12 }}>{assessment.disclaimer}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>
    </AppLayout>
  )
}
