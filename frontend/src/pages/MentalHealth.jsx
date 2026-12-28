import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { assessMentalHealth, mentalHealthChat } from '../lib/api'
import { Brain, Heart, Phone, ChevronRight, Check, AlertTriangle, Send, User, Sparkles, Loader2, Info, Shield } from 'lucide-react'
import toast from 'react-hot-toast'

const ASSESSMENTS = {
  PHQ9: {
    label: 'PHQ-9 Depression Screen',
    desc: 'Patient Health Questionnaire — gold standard depression screening',
    color: '#FF6B9D',
    icon: '💙',
    questions: [
      'Little interest or pleasure in doing things',
      'Feeling down, depressed, or hopeless',
      'Trouble falling or staying asleep, or sleeping too much',
      'Feeling tired or having little energy',
      'Poor appetite or overeating',
      'Feeling bad about yourself — or that you are a failure',
      'Trouble concentrating on things (reading, watching TV)',
      'Moving or speaking slowly noticed by others, or being fidgety/restless',
      'Thoughts that you would be better off dead, or hurting yourself',
    ],
    scoring: { minimal: [0, 4], mild: [5, 9], moderate: [10, 14], moderatelySevere: [15, 19], severe: [20, 27] },
  },
  GAD7: {
    label: 'GAD-7 Anxiety Screen',
    desc: 'Generalized Anxiety Disorder 7-item scale',
    color: '#7B61FF',
    icon: '😰',
    questions: [
      'Feeling nervous, anxious, or on edge',
      'Not being able to stop or control worrying',
      'Worrying too much about different things',
      'Trouble relaxing',
      'Being so restless that it\'s hard to sit still',
      'Becoming easily annoyed or irritable',
      'Feeling afraid as if something awful might happen',
    ],
    scoring: { minimal: [0, 4], mild: [5, 9], moderate: [10, 14], severe: [15, 21] },
  },
  PCL5: {
    label: 'PCL-5 PTSD Screen',
    desc: 'PTSD Checklist for DSM-5 — trauma screening',
    color: '#FFB74D',
    icon: '🌪️',
    questions: [
      'Repeated, disturbing, and unwanted memories of a stressful experience',
      'Repeated, disturbing dreams of a stressful experience',
      'Suddenly feeling or acting as if stressful experience were happening again',
      'Feeling very upset when something reminded you of stressful experience',
      'Having strong physical reactions (pounding heart, sweating) to reminders',
      'Avoiding memories or thoughts related to the stressful experience',
      'Avoiding external reminders (people, places, activities)',
      'Trouble remembering important parts of the stressful experience',
      'Having strong negative beliefs about yourself, others, or the world',
      'Blaming yourself or someone else for the stressful experience',
    ],
    scoring: { minimal: [0, 19], moderate: [20, 39], severe: [40, 50] },
  },
}

const ANSWER_OPTIONS = [
  { label: 'Not at all',         value: 0 },
  { label: 'Several days',       value: 1 },
  { label: 'More than half the days', value: 2 },
  { label: 'Nearly every day',   value: 3 },
]

const RESOURCES = [
  { name: 'iCall (TISS)', number: '9152987821', type: 'Counselling', color: '#7B61FF', hours: 'Mon-Sat 8AM-10PM' },
  { name: 'Vandrevala Foundation', number: '1860-2662-345', type: 'Crisis', color: '#FF6B9D', hours: '24/7 Free' },
  { name: 'NIMHANS Helpline', number: '080-46110007', type: 'Psychiatric', color: '#00B4D8', hours: 'Weekdays' },
  { name: 'Snehi', number: '044-24640050', type: 'Emotional Support', color: '#00E676', hours: 'Daily 8AM-10PM' },
  { name: 'iMind Mental Health', number: '9-000-945-440', type: 'Counselling', color: '#FFB74D', hours: '9AM-9PM' },
]

function ScoreDisplay({ type, total, assessment }) {
  const ranges = assessment.scoring
  let level = 'minimal', levelColor = '#00E676', advice = ''

  if (type === 'PHQ9') {
    if (total >= 20) { level = 'Severe'; levelColor = '#FF3B4E'; advice = 'Immediate professional help recommended. Please call a helpline now.' }
    else if (total >= 15) { level = 'Moderately Severe'; levelColor = '#FF3B4E'; advice = 'Please consult a psychiatrist this week.' }
    else if (total >= 10) { level = 'Moderate'; levelColor = '#FFB74D'; advice = 'Consider speaking with a therapist or counsellor.' }
    else if (total >= 5) { level = 'Mild'; levelColor = '#FFB74D'; advice = 'Monitor your mood. Try mindfulness, exercise, and social connection.' }
    else { level = 'Minimal'; levelColor = '#00E676'; advice = 'No significant depression symptoms. Keep up healthy habits!' }
  } else if (type === 'GAD7') {
    if (total >= 15) { level = 'Severe Anxiety'; levelColor = '#FF3B4E'; advice = 'Please seek psychiatric consultation urgently.' }
    else if (total >= 10) { level = 'Moderate'; levelColor = '#FFB74D'; advice = 'Anxiety is impacting your life. Consider therapy.' }
    else if (total >= 5) { level = 'Mild'; levelColor = '#FFB74D'; advice = 'Some anxiety present. Try relaxation techniques.' }
    else { level = 'Minimal'; levelColor = '#00E676'; advice = 'Anxiety within normal range. Great job!' }
  } else {
    if (total >= 40) { level = 'Severe PTSD'; levelColor = '#FF3B4E'; advice = 'Please seek trauma-specialized therapist immediately.' }
    else if (total >= 20) { level = 'Moderate'; levelColor = '#FFB74D'; advice = 'PTSD symptoms present. Trauma therapy recommended.' }
    else { level = 'Minimal'; levelColor = '#00E676'; advice = 'Minimal PTSD symptoms.' }
  }

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
      style={{
        background: `linear-gradient(135deg, ${levelColor}18, ${levelColor}06)`,
        border: `1px solid ${levelColor}40`,
        borderRadius: 16, padding: 24, marginTop: 20,
      }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          background: `${levelColor}18`, border: `3px solid ${levelColor}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column',
        }}>
          <span className="font-head" style={{ fontSize: '1.5rem', color: levelColor }}>{total}</span>
          <span style={{ fontSize: '0.6rem', color: levelColor }}>/{type === 'GAD7' ? 21 : 27}</span>
        </div>
        <div>
          <p className="text-muted" style={{ fontSize: '0.72rem', marginBottom: 4 }}>YOUR RESULT</p>
          <h3 className="font-head" style={{ fontSize: '1.2rem', color: levelColor, marginBottom: 4 }}>{level}</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.5, maxWidth: 340 }}>{advice}</p>
        </div>
      </div>
      {total >= 10 && (
        <div className="alert-warning" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Heart size={16} style={{ color: '#FFB74D', flexShrink: 0 }} />
          <span style={{ fontSize: '0.82rem' }}>
            You are not alone. Millions face similar challenges. Please reach out — helplines are free, confidential, and non-judgmental.
          </span>
        </div>
      )}
    </motion.div>
  )
}

// ── Crisis Banner (non-dismissible on CRITICAL) ──────────────────────────────
function CrisisBanner({ level, helplinesRef }) {
  const isCritical = level === 'CRITICAL'
  const isHigh = level === 'HIGH'

  const scrollToHelplines = () => {
    if (helplinesRef?.current) {
      helplinesRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        padding: '14px 18px',
        borderRadius: 12,
        marginBottom: 16,
        background: isCritical ? 'rgba(255,59,78,0.18)' : 'rgba(255,183,77,0.14)',
        border: `2px solid ${isCritical ? 'rgba(255,59,78,0.6)' : 'rgba(255,183,77,0.5)'}`,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 10,
        alignItems: 'center',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
        <AlertTriangle size={18} style={{ color: isCritical ? '#FF3B4E' : '#FFB74D', flexShrink: 0 }} />
        <div>
          <p style={{ fontSize: '0.82rem', fontWeight: 700, color: isCritical ? '#FF3B4E' : '#FFB74D', marginBottom: 2 }}>
            {isCritical ? '🚨 Crisis Support Available' : '⚠️ You May Need Extra Support'}
          </p>
          <p style={{ fontSize: '0.75rem', color: isCritical ? '#FFB4BB' : '#FFE0A0', lineHeight: 1.4 }}>
            {isCritical
              ? 'iCall: 9152987821 • Vandrevala: 1860-2662-345 (24/7 free)'
              : 'Vandrevala: 1860-2662-345 — free, confidential, 24/7'
            }
          </p>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <a href="tel:18602662345" style={{ textDecoration: 'none' }}>
          <button
            style={{
              background: isCritical ? 'rgba(255,59,78,0.2)' : 'rgba(255,183,77,0.2)',
              border: `1px solid ${isCritical ? 'rgba(255,59,78,0.5)' : 'rgba(255,183,77,0.5)'}`,
              borderRadius: 8, padding: '7px 13px', cursor: 'pointer',
              color: isCritical ? '#FF3B4E' : '#FFB74D',
              fontSize: '0.75rem', fontFamily: 'var(--font-head)',
              display: 'flex', alignItems: 'center', gap: 5,
            }}
          >
            <Phone size={12} /> Talk to a Human
          </button>
        </a>
        <button
          onClick={scrollToHelplines}
          style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 8, padding: '7px 13px', cursor: 'pointer',
            color: 'var(--gray)', fontSize: '0.75rem', fontFamily: 'var(--font-head)',
          }}
        >
          All Helplines ↓
        </button>
      </div>
    </motion.div>
  )
}

// ── Support Companion Chat ────────────────────────────────────────────────────
function MentalHealthChat({ helplinesRef }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Main yahan hoon — sunne ke liye aur support karne ke liye. 💙\n\nMain ek AI companion hoon, therapist ya doctor nahi. Kuch bhi share karo — bina judge kiye sunuunga." }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [crisisLevel, setCrisisLevel] = useState('LOW')   // LOW | MODERATE | HIGH | CRITICAL
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // Auto-scroll to helplines section on CRITICAL
  useEffect(() => {
    if (crisisLevel === 'CRITICAL' && helplinesRef?.current) {
      setTimeout(() => {
        helplinesRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 600)
    }
  }, [crisisLevel, helplinesRef])

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMsg = input.trim()
    const newMessages = [...messages, { role: 'user', content: userMsg }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const response = await mentalHealthChat(newMessages)
      setMessages(prev => [...prev, { role: 'assistant', content: response.reply }])

      // Update crisis level — only escalate, never de-escalate during session
      const levels = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL']
      const newLevel = response.crisis_level || (response.crisis ? 'HIGH' : 'LOW')
      if (levels.indexOf(newLevel) > levels.indexOf(crisisLevel)) {
        setCrisisLevel(newLevel)
      }
    } catch (err) {
      toast.error("Failed to reach your AI companion.")
    } finally {
      setLoading(false)
    }
  }

  const showCrisisBanner = crisisLevel === 'CRITICAL' || crisisLevel === 'HIGH' || crisisLevel === 'MODERATE'

  return (
    <div style={{ marginTop: 24 }}>
      {/* Non-dismissible banner for HIGH/CRITICAL */}
      <AnimatePresence>
        {showCrisisBanner && (
          <CrisisBanner level={crisisLevel} helplinesRef={helplinesRef} />
        )}
      </AnimatePresence>

      <div className="glass" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: 500, background: 'rgba(255, 255, 255, 0.02)', border: crisisLevel === 'CRITICAL' ? '1px solid rgba(255,59,78,0.35)' : undefined }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'linear-gradient(90deg, rgba(255,107,157,0.05), rgba(123,97,255,0.05))', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(123,97,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Heart size={18} style={{ color: '#FF6B9D' }} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 className="font-head" style={{ fontSize: '0.95rem', color: 'var(--white)' }}>Support Companion</h3>
            <p style={{ fontSize: '0.68rem', color: 'var(--gray)' }}>Empathetic Listening • Evidence-based Coping • Crisis-aware</p>
          </div>
          {crisisLevel === 'CRITICAL' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,59,78,0.15)', border: '1px solid rgba(255,59,78,0.4)', borderRadius: 8, padding: '4px 10px' }}>
              <Shield size={12} style={{ color: '#FF3B4E' }} />
              <span style={{ fontSize: '0.65rem', color: '#FF3B4E', fontWeight: 700 }}>CRISIS MODE</span>
            </div>
          )}
        </div>

        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {messages.map((msg, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                padding: '12px 16px',
                borderRadius: msg.role === 'user' ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                background: msg.role === 'user' ? 'rgba(123,97,255,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${msg.role === 'user' ? 'rgba(123,97,255,0.3)' : 'rgba(255,255,255,0.1)'}`,
                fontSize: '0.88rem',
                lineHeight: 1.6,
                color: 'var(--white)',
                whiteSpace: 'pre-wrap'
              }}>
              {msg.content}
            </motion.div>
          ))}
          {loading && (
            <div style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,0.05)', padding: '12px 16px', borderRadius: '18px 18px 18px 2px', display: 'flex', gap: 4 }}>
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          )}
        </div>

        <div style={{ padding: 16, borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', gap: 10 }}>
          <input
            className="input-glass"
            placeholder="Share how you're feeling..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            style={{ flex: 1, borderRadius: 12 }}
          />
          <button onClick={handleSend} disabled={loading || !input.trim()}
            style={{
              width: 44, height: 44, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--teal)', border: 'none', color: 'var(--navy)', cursor: 'pointer', transition: 'all 0.2s'
            }}>
            {loading ? <Loader2 size={18} className="spin-fast" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function MentalHealth() {
  const [activeType, setActiveType] = useState('PHQ9')
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const helplinesRef = useRef(null)

  const assessment = ASSESSMENTS[activeType]
  const total = assessment.questions.reduce((sum, _, i) => sum + (answers[i] ?? 0), 0)
  const answered = Object.keys(answers).length
  const isComplete = answered === assessment.questions.length

  const reset = () => { setAnswers({}); setSubmitted(false) }
  const switchType = (t) => { setActiveType(t); reset() }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        {/* Crisis Banner — always visible */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
          padding: '10px 18px', borderRadius: 12, marginBottom: 24,
          background: 'linear-gradient(90deg, rgba(123,97,255,0.12), rgba(255,107,157,0.08))',
          border: '1px solid rgba(123,97,255,0.3)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Heart size={16} style={{ color: '#FF6B9D' }} />
            <span style={{ fontSize: '0.82rem', color: '#FFB4D8' }}>
              If you're in crisis or feeling suicidal, please call <strong>iCall: 9152987821</strong> or <strong>Vandrevala: 1860-2662-345</strong> — free & confidential
            </span>
          </div>
          <a href="tel:9152987821" style={{ textDecoration: 'none' }}>
            <button style={{ background: 'rgba(123,97,255,0.2)', border: '1px solid rgba(123,97,255,0.4)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', color: '#7B61FF', fontSize: '0.78rem', fontFamily: 'var(--font-head)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Phone size={12} /> Call Now
            </button>
          </a>
        </div>

        <div style={{ marginBottom: 24 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span style={{ background: 'linear-gradient(135deg, #FF6B9D, #7B61FF)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Mental Health</span>
          </h1>
          <p className="text-muted">Standardized screening tools • Compassionate AI support • Indian helpline resources</p>
        </div>

        <div className="mental-health-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
          <div>
            {/* Assessment tabs */}
            <div className="tab-switch" style={{ marginBottom: 20 }}>
              {Object.entries(ASSESSMENTS).map(([key, val]) => (
                <button key={key} className={`tab-btn ${activeType === key ? 'active' : ''}`} onClick={() => switchType(key)}>
                  {val.icon} {key}
                </button>
              ))}
            </div>

            <div className="glass" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                <span style={{ fontSize: '1.4rem' }}>{assessment.icon}</span>
                <div>
                  <h2 className="font-head" style={{ fontSize: '1rem', color: assessment.color }}>{assessment.label}</h2>
                  <p className="text-muted" style={{ fontSize: '0.75rem' }}>{assessment.desc}</p>
                </div>
              </div>
              <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: 20, borderTop: '1px solid var(--glass-border)', paddingTop: 12, marginTop: 12 }}>
                Over the last <strong style={{ color: 'var(--white)' }}>2 weeks</strong>, how often have you been bothered by the following problems?
              </p>

              {/* Progress */}
              <div className="prob-bar" style={{ marginBottom: 20 }}>
                <div className="prob-bar-fill" style={{ width: `${(answered / assessment.questions.length) * 100}%`, transition: 'width 0.3s' }} />
              </div>

              <AnimatePresence mode="wait">
                {!submitted ? (
                  <motion.div key="questions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {assessment.questions.map((q, i) => (
                      <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                        style={{ marginBottom: 20, paddingBottom: 20, borderBottom: i < assessment.questions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                        <p style={{ fontSize: '0.88rem', marginBottom: 12, lineHeight: 1.5 }}>
                          <span className="font-mono" style={{ color: assessment.color, marginRight: 8, fontSize: '0.75rem' }}>{i + 1}.</span>
                          {q}
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                          {ANSWER_OPTIONS.map(opt => (
                            <button key={opt.value} onClick={() => setAnswers(p => ({ ...p, [i]: opt.value }))}
                              style={{
                                padding: '8px 12px', borderRadius: 9, cursor: 'pointer', fontSize: '0.8rem',
                                background: answers[i] === opt.value ? `${assessment.color}22` : 'rgba(255,255,255,0.04)',
                                border: `1px solid ${answers[i] === opt.value ? assessment.color + '60' : 'var(--glass-border)'}`,
                                color: answers[i] === opt.value ? assessment.color : 'var(--gray)',
                                transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
                              }}>
                              {answers[i] === opt.value && <Check size={11} />}
                              <span>{opt.label}</span>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    ))}

                    <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                      <button className="btn-primary" onClick={() => setSubmitted(true)} disabled={!isComplete}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        <Brain size={16} />
                        {isComplete ? 'See My Results' : `Answer all ${assessment.questions.length} questions`}
                      </button>
                      <button onClick={reset} className="btn-ghost">Reset</button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <ScoreDisplay type={activeType} total={total} assessment={assessment} />
                    <button onClick={reset} className="btn-ghost" style={{ marginTop: 16 }}>
                      Retake Assessment
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* AI Mental Health Chat */}
            <MentalHealthChat helplinesRef={helplinesRef} />
          </div>

          {/* Resources */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div ref={helplinesRef} className="glass" style={{ padding: 20, scrollMarginTop: 80 }}>
              <h3 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 14, color: '#FF6B9D' }}>
                💙 Indian Helplines
              </h3>
              {RESOURCES.map((r, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                  style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 10, background: `${r.color}0C`, border: `1px solid ${r.color}28` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <div>
                      <p className="font-head" style={{ fontSize: '0.82rem', color: r.color }}>{r.name}</p>
                      <p style={{ fontSize: '0.65rem', color: 'var(--gray)' }}>{r.type} • {r.hours}</p>
                    </div>
                    <a href={`tel:${r.number}`} style={{ textDecoration: 'none' }}>
                      <button style={{ background: `${r.color}18`, border: `1px solid ${r.color}40`, borderRadius: 7, padding: '5px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, color: r.color, fontSize: '0.7rem' }}>
                        <Phone size={11} />
                      </button>
                    </a>
                  </div>
                  <a href={`tel:${r.number}`} style={{ textDecoration: 'none' }}>
                    <span className="font-mono" style={{ fontSize: '0.88rem', color: r.color }}>{r.number}</span>
                  </a>
                </motion.div>
              ))}
            </div>

            <div className="glass" style={{ padding: 18, borderLeft: '3px solid #7B61FF' }}>
              <h4 className="font-head" style={{ fontSize: '0.85rem', marginBottom: 10, color: '#7B61FF' }}>🧘 Self-Care Tips</h4>
              {['5-4-3-2-1 grounding technique when anxious', 'Box breathing: 4 in, 4 hold, 4 out, 4 hold', 'Journaling 10 min before bed', 'Daily walk in sunlight', 'Limit alcohol and caffeine', 'Connect with 1 trusted person daily'].map((tip, i) => (
                <div key={i} style={{ display: 'flex', gap: 7, marginBottom: 6 }}>
                  <span style={{ color: '#7B61FF', fontSize: '0.7rem', marginTop: 2 }}>▸</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--gray)', lineHeight: 1.5 }}>{tip}</span>
                </div>
              ))}
            </div>

            <div className="disclaimer">
              ⚠️ These assessments are screening tools only. A positive result does NOT mean you have a disorder — only a licensed mental health professional can diagnose.
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
