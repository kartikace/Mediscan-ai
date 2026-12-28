import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { checkEmergency } from '../lib/api'
import { Zap, Phone, MapPin, Mic, AlertTriangle, ChevronDown, ChevronUp, Heart, Wind, Flame, Droplets, Brain } from 'lucide-react'
import toast from 'react-hot-toast'

const EMERGENCY_KEYWORDS = [
  'chest pain', 'can\'t breathe', 'not breathing', 'unconscious', 'bleeding', 'stroke',
  'seizure', 'heart attack', 'choking', 'overdose', 'poisoning', 'drowning',
]

const EMERGENCY_NUMBERS = [
  { number: '108', label: 'Ambulance',   icon: '🚑', color: '#FF3B4E' },
  { number: '112', label: 'Emergency',   icon: '🚨', color: '#FF3B4E' },
  { number: '102', label: 'Ambulance (Alt)', icon: '🏥', color: '#FF8C00' },
  { number: '1800-180-8080', label: 'Health Helpline', icon: '📞', color: '#FFB74D' },
  { number: '104',  label: 'Medical Aid', icon: '💊', color: '#FFB74D' },
  { number: '9152987821', label: 'iCall Mental', icon: '🧠', color: '#7B61FF' },
]

const FIRST_AID_GUIDES = [
  {
    id: 'heart', icon: Heart, color: '#FF3B4E', title: 'Heart Attack',
    symptoms: ['Chest pain/pressure', 'Left arm pain', 'Jaw pain', 'Shortness of breath', 'Sweating/nausea'],
    steps: [
      'Call 108 IMMEDIATELY — do not wait',
      'Have patient sit or lie comfortably, loosen clothing',
      'Give one aspirin (325mg) if available & not allergic',
      'Start CPR if unconscious and not breathing (30 compressions, 2 breaths)',
      'Use AED if available',
      'Do NOT give food or water',
      'Stay on the line with emergency services',
    ],
    doNot: ['Do not leave the patient alone', 'Do not give nitroglycerin without doctor advice'],
  },
  {
    id: 'stroke', icon: Brain, color: '#7B61FF', title: 'Stroke',
    symptoms: ['Face drooping', 'Arm weakness', 'Speech difficulty', 'Sudden severe headache', 'Vision problems'],
    steps: [
      'Use FAST: Face, Arm, Speech, Time to call 108',
      'Note the exact time symptoms started',
      'Keep patient calm and lying flat',
      'Do NOT give food, water, or medicine',
      'Do NOT let them fall asleep',
      'Keep them still until ambulance arrives',
    ],
    doNot: ['Do not give aspirin (unlike heart attack)', 'Do not tilt head back'],
  },
  {
    id: 'breathing', icon: Wind, color: '#00B4D8', title: 'Breathing Emergency',
    symptoms: ['Cannot breathe', 'Blue/purple lips', 'Choking', 'Asthma attack'],
    steps: [
      'Call 108 immediately',
      'Sit patient upright, leaning slightly forward',
      'For choking: Give 5 back blows between shoulder blades',
      'Then 5 abdominal thrusts (Heimlich maneuver)',
      'Repeat until object is dislodged',
      'If asthma: use inhaler immediately, 4 puffs through spacer',
    ],
    doNot: ['Do not tilt head back if choking', 'Do not do blind finger sweeps in mouth'],
  },
  {
    id: 'burns', icon: Flame, color: '#FFB74D', title: 'Burns',
    symptoms: ['Skin redness', 'Blistering', 'Charring', 'Severe pain'],
    steps: [
      'Remove from heat source safely',
      'Cool with running cool (not cold/ice) water for 20 minutes',
      'Remove jewellery/watches near burn area',
      'Cover with clean, non-fluffy material',
      'Call 108 for severe, large, or face/hand burns',
      'Give painkillers if available (Paracetamol)',
    ],
    doNot: ['Do NOT use ice', 'Do NOT apply butter, toothpaste, or oil', 'Do not burst blisters'],
  },
  {
    id: 'bleeding', icon: Droplets, color: '#FF6B9D', title: 'Severe Bleeding',
    symptoms: ['Heavy blood loss', 'Deep cuts', 'Puncture wounds'],
    steps: [
      'Apply firm direct pressure with clean cloth',
      'Maintain pressure for 10-15 minutes without peeking',
      'If blood soaks through, add more cloth on top — do not remove',
      'Elevate injured area above heart if possible',
      'Call 108 for uncontrollable bleeding',
      'Use tourniquet for limb bleeding only if uncontrollable',
    ],
    doNot: ['Do NOT remove embedded objects', 'Do NOT remove bloodsoaked cloth'],
  },
]

export default function Emergency() {
  const [symptomText, setSymptomText] = useState('')
  const [detecting, setDetecting] = useState(false)
  const [result, setResult] = useState(null)
  const [expandedGuide, setExpandedGuide] = useState(null)
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)

  const handleCheck = async () => {
    if (!symptomText.trim()) {
      toast.error('Describe your emergency situation')
      return
    }
    setDetecting(true)
    try {
      const data = await checkEmergency(symptomText)
      setResult(data)
    } catch {
      toast.error('Emergency detection service unavailable. Please call 108 or 112 immediately if this is a life-threatening situation.')
    } finally {
      setDetecting(false)
    }
  }

  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast.error('Voice input not supported in this browser. Use Chrome.')
      return
    }
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      return
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SR()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      setSymptomText(transcript)
      setListening(false)
    }
    recognition.onerror = () => { setListening(false); toast.error('Microphone error') }
    recognition.onend = () => setListening(false)
    recognition.start()
    recognitionRef.current = recognition
    setListening(true)
    toast.success('Listening... speak now')
  }

  const shareLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        const url = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`
        window.open(url, '_blank')
        toast.success('Location opened in Maps')
      }, () => toast.error('Could not get location'))
    } else {
      toast.error('Location not supported')
    }
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="alert-emergency"
          style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 20 }}
        >
          <div className="heartbeat" style={{ fontSize: '2.6rem', flexShrink: 0 }}>🚨</div>
          <div style={{ flex: 1 }}>
            <h1 className="font-head" style={{ fontSize: '1.7rem', color: '#FF3B4E', marginBottom: 4 }}>
              Emergency Triage Assistant
            </h1>
            <p style={{ color: '#FFB4BB', fontSize: '0.88rem' }}>
              Detects emergencies instantly • First aid guides • Tap-to-call emergency numbers
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a href="tel:108">
              <motion.button whileTap={{ scale: 0.95 }} className="btn-danger"
                style={{ fontSize: '1.1rem', padding: '12px 24px', minWidth: 100 }}>
                📞 108
              </motion.button>
            </a>
            <a href="tel:112">
              <motion.button whileTap={{ scale: 0.95 }} className="btn-danger"
                style={{ fontSize: '1.1rem', padding: '12px 24px', minWidth: 100 }}>
                📞 112
              </motion.button>
            </a>
          </div>
        </motion.div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, marginBottom: 24 }}>

          {/* Emergency Detector */}
          <div>
            <div className="glass" style={{ padding: 24, marginBottom: 20 }}>
              <h2 className="font-head" style={{ fontSize: '1rem', marginBottom: 6 }}>
                🔍 Describe the Emergency
              </h2>
              <p className="text-muted" style={{ fontSize: '0.83rem', marginBottom: 16 }}>
                Type or speak what's happening — AI detects emergency type instantly
              </p>
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                <textarea
                  className="input-glass"
                  value={symptomText}
                  onChange={e => setSymptomText(e.target.value)}
                  placeholder={`Examples:\n"My father has severe chest pain, left arm numb"\n"Child is unconscious, not breathing"\n"Person collapsed after seizure"`}
                  style={{ height: 110, resize: 'none', lineHeight: 1.6 }}
                />
              </div>

              {/* Quick symptom chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                {['Chest pain', 'Difficulty breathing', 'Unconscious', 'Seizure', 'Stroke signs', 'Heavy bleeding'].map(s => (
                  <button key={s} onClick={() => setSymptomText(s)} className="chip"
                    style={{ color: '#FF3B4E', borderColor: 'rgba(255,59,78,0.3)' }}>
                    {s}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={toggleVoice}
                  style={{
                    background: listening ? 'rgba(255,59,78,0.2)' : 'rgba(0,212,170,0.1)',
                    border: `1px solid ${listening ? 'rgba(255,59,78,0.5)' : 'rgba(0,212,170,0.3)'}`,
                    borderRadius: 10, padding: '11px 16px', cursor: 'pointer',
                    color: listening ? '#FF3B4E' : 'var(--teal)',
                    display: 'flex', alignItems: 'center', gap: 6,
                    fontFamily: 'var(--font-head)', fontSize: '0.82rem',
                    animation: listening ? 'teal-pulse 1s ease-in-out infinite' : 'none',
                  }}>
                  <Mic size={16} />
                  {listening ? 'Listening...' : 'Voice'}
                </button>
                <button onClick={handleCheck} disabled={detecting || !symptomText.trim()}
                  className="btn-danger"
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Zap size={16} />
                  {detecting ? 'Detecting...' : 'Detect Emergency'}
                </button>
                <button onClick={shareLocation}
                  style={{
                    background: 'rgba(255,183,77,0.12)', border: '1px solid rgba(255,183,77,0.3)',
                    borderRadius: 10, padding: '11px 16px', cursor: 'pointer',
                    color: '#FFB74D', display: 'flex', alignItems: 'center', gap: 6,
                    fontFamily: 'var(--font-head)', fontSize: '0.82rem',
                  }}>
                  <MapPin size={16} />
                  My Location
                </button>
              </div>
            </div>

            {/* Detection Result */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className={result.is_emergency ? 'alert-emergency emergency-pulse' : 'alert-success'}
                  style={{ marginBottom: 20 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <AlertTriangle size={20} style={{ color: result.is_emergency ? '#FF3B4E' : '#00E676', flexShrink: 0 }} />
                    <h3 className="font-head" style={{ color: result.is_emergency ? '#FF3B4E' : '#00E676' }}>
                      {result.condition || (result.is_emergency ? 'EMERGENCY DETECTED' : 'No Emergency Detected')}
                    </h3>
                  </div>
                  <p style={{ fontSize: '0.88rem', marginBottom: result.first_aid_steps?.length ? 12 : 0, lineHeight: 1.6 }}>
                    {result.message}
                  </p>
                  {result.first_aid_steps?.length > 0 && (
                    <div>
                      <p className="font-mono" style={{ fontSize: '0.68rem', color: '#FF8888', marginBottom: 8, letterSpacing: '1px' }}>IMMEDIATE ACTIONS</p>
                      {result.first_aid_steps.map((step, i) => (
                        <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 6 }}>
                          <span style={{ color: '#FF3B4E', fontWeight: 800, fontFamily: 'var(--font-mono)', minWidth: 20 }}>{i + 1}.</span>
                          <span style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>{step}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* First Aid Guides */}
            <h2 className="font-head" style={{ fontSize: '1rem', marginBottom: 16 }}>📋 First Aid Guides</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {FIRST_AID_GUIDES.map((guide) => {
                const Icon = guide.icon
                const isOpen = expandedGuide === guide.id
                return (
                  <motion.div key={guide.id} layout className="glass" style={{ overflow: 'hidden' }}>
                    <button
                      onClick={() => setExpandedGuide(isOpen ? null : guide.id)}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: 14,
                        padding: '14px 20px', background: 'transparent', border: 'none',
                        cursor: 'pointer', textAlign: 'left',
                      }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                        background: `${guide.color}18`, border: `1px solid ${guide.color}38`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Icon size={18} style={{ color: guide.color }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="font-head" style={{ color: 'var(--white)', fontSize: '0.92rem' }}>{guide.title}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {guide.symptoms.slice(0, 3).map((s, i) => (
                            <span key={i} className="badge" style={{
                              background: `${guide.color}14`, color: guide.color, border: `1px solid ${guide.color}30`,
                              fontSize: '0.6rem',
                            }}>{s}</span>
                          ))}
                        </div>
                      </div>
                      {isOpen ? <ChevronUp size={16} style={{ color: 'var(--gray)' }} /> : <ChevronDown size={16} style={{ color: 'var(--gray)' }} />}
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          style={{ overflow: 'hidden' }}>
                          <div style={{ padding: '0 20px 20px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
                              <div>
                                <p className="font-mono text-muted" style={{ fontSize: '0.62rem', letterSpacing: '1px', marginBottom: 10 }}>
                                  STEP-BY-STEP ACTIONS
                                </p>
                                {guide.steps.map((step, i) => (
                                  <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                                    <span style={{
                                      width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                                      background: `${guide.color}20`, border: `1px solid ${guide.color}40`,
                                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                                      fontSize: '0.65rem', color: guide.color, fontFamily: 'var(--font-mono)', fontWeight: 700,
                                    }}>{i + 1}</span>
                                    <span style={{ fontSize: '0.83rem', lineHeight: 1.5, color: 'var(--gray-light)' }}>{step}</span>
                                  </div>
                                ))}
                              </div>
                              <div>
                                <p className="font-mono text-muted" style={{ fontSize: '0.62rem', letterSpacing: '1px', marginBottom: 10 }}>
                                  ⚠️ DO NOT
                                </p>
                                {guide.doNot.map((d, i) => (
                                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                    <span style={{ color: '#FF3B4E', fontWeight: 700, flexShrink: 0 }}>✗</span>
                                    <span style={{ fontSize: '0.83rem', color: '#FF8888', lineHeight: 1.5 }}>{d}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )
              })}
            </div>
          </div>

          {/* Right: Emergency Numbers */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="glass" style={{ padding: 20 }}>
              <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 16, color: '#FF3B4E' }}>
                📞 Emergency Numbers — India
              </h3>
              {EMERGENCY_NUMBERS.map(({ number, label, icon, color }) => (
                <a key={number} href={`tel:${number}`} style={{ textDecoration: 'none', display: 'block', marginBottom: 10 }}>
                  <motion.div
                    whileHover={{ scale: 1.02, x: 4 }}
                    whileTap={{ scale: 0.97 }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 16px', borderRadius: 12,
                      background: `${color}12`, border: `1px solid ${color}30`,
                      cursor: 'pointer',
                    }}>
                    <span style={{ fontSize: '1.3rem' }}>{icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color, fontWeight: 700 }}>{number}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--gray)' }}>{label}</div>
                    </div>
                    <Phone size={14} style={{ color }} />
                  </motion.div>
                </a>
              ))}
            </div>

            {/* Mental Health Crisis */}
            <div className="glass" style={{ padding: 18, borderLeft: '3px solid #7B61FF' }}>
              <h3 className="font-head" style={{ fontSize: '0.88rem', color: '#7B61FF', marginBottom: 10 }}>
                🧠 Mental Health Crisis
              </h3>
              {[
                { name: 'iCall', number: '9152987821' },
                { name: 'Vandrevala Foundation', number: '1860-2662-345' },
                { name: 'NIMHANS', number: '080-46110007' },
              ].map(({ name, number }) => (
                <a key={name} href={`tel:${number}`} style={{ textDecoration: 'none', display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>{name}</span>
                  <span className="font-mono" style={{ fontSize: '0.8rem', color: '#7B61FF' }}>{number}</span>
                </a>
              ))}
            </div>

            {/* Disclaimer */}
            <div className="disclaimer" style={{ marginTop: 16, background: 'rgba(230,126,0,0.08)', border: '1px solid rgba(230,126,0,0.2)', padding: '12px 16px', borderRadius: 8, color: '#A85800', fontSize: '0.85rem' }}>
              ⚠️ In case of medical emergency, call 108 immediately. Do not rely on this app for emergency guidance.
            </div>

            {/* AED Locator */}
            <div className="glass" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', marginBottom: 8 }}>💔</div>
              <h4 className="font-head" style={{ fontSize: '0.85rem', marginBottom: 6 }}>Find Nearest AED</h4>
              <p className="text-muted" style={{ fontSize: '0.75rem', marginBottom: 12 }}>
                Automated External Defibrillator for cardiac arrest
              </p>
              <button
                onClick={shareLocation}
                className="btn-ghost btn-sm"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <MapPin size={13} />
                Search Near Me
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
