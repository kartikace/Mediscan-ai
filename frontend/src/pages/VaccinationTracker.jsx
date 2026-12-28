import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { Syringe, CheckCircle, Clock, AlertCircle, User, Calendar, MapPin, Bell, ChevronDown, ChevronUp, Loader } from 'lucide-react'
import { getVaccineSchedule } from '../lib/api'

const STATUS_CONFIG = {
  done:     { color: '#00E676', bg: 'rgba(0,230,118,0.1)',  label: 'Completed', Icon: CheckCircle },
  upcoming: { color: '#00B4D8', bg: 'rgba(0,180,216,0.1)', label: 'Upcoming',  Icon: Clock },
  overdue:  { color: '#FF3B4E', bg: 'rgba(255,59,78,0.1)', label: 'Overdue!',  Icon: AlertCircle },
}

const ALL_VACCINES = [
  { name: 'COVID-19 Booster', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: 'All adults 18+', info: 'Booster dose recommended every 6-12 months for high-risk groups.', ageGroup: 'adult' },
  { name: 'Influenza (Flu)', due: 'Check Info', status: 'upcoming', emoji: '🦠', ages: 'Annual, all adults', info: 'Annual flu vaccine before monsoon/winter season.', ageGroup: 'adult' },
  { name: 'Hepatitis B', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: '0, 1, 6 months', info: '3-dose series. Check immunity if not vaccinated as a child.', ageGroup: 'all' },
  { name: 'Tetanus (Td/Tdap)', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: 'Every 10 years', info: 'Booster every 10 years. Tdap recommended for pregnant women.', ageGroup: 'adult' },
  { name: 'Pneumococcal (PCV)', due: 'Check Info', status: 'upcoming', emoji: '🫁', ages: 'Age 65+ / immunocompromised', info: 'Protects against bacterial pneumonia, meningitis.', ageGroup: 'senior' },
  { name: 'HPV (Gardasil)', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: 'Age 9–26 (both genders)', info: 'Prevents cervical cancer, genital warts. 2-3 dose series.', ageGroup: 'teen' },
  { name: 'MMR (Measles-Mumps-Rubella)', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: '12 months + 15 months', info: 'Two doses in childhood. Adults born after 1957 may need 1 dose.', ageGroup: 'child' },
  { name: 'Varicella (Chickenpox)', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: '12-15 months + 4-6 years', info: 'If never had chickenpox or vaccine, 2 doses for adults.', ageGroup: 'child' },
  { name: 'Typhoid (TCV)', due: 'Check Info', status: 'upcoming', emoji: '🧫', ages: 'Every 2-3 years (endemic areas)', info: 'Particularly important for India. New TCV vaccine for children.', ageGroup: 'all' },
  { name: 'Hepatitis A', due: 'Check Info', status: 'upcoming', emoji: '💉', ages: '2 doses, 6 months apart', info: 'Important for food handlers, travelers, liver disease patients.', ageGroup: 'all' },
  { name: 'Meningococcal', due: 'Check Info', status: 'upcoming', emoji: '🧠', ages: 'Pilgrims, students, travelers', info: 'Required for Hajj/Umrah. Recommended for Kumbh Mela.', ageGroup: 'adult' },
  { name: 'Rabies (Pre-exposure)', due: 'Check Info', status: 'upcoming', emoji: '🐕', ages: 'High-risk (vets, animal handlers)', info: '3-dose pre-exposure series. Post-exposure after animal bite.', ageGroup: 'adult' },
]

const BABY_VACCINES = [
  { age: 'Birth', vaccines: ['BCG', 'OPV-0', 'Hepatitis B-1'], status: 'done' },
  { age: '6 weeks', vaccines: ['DPT-1', 'OPV-1', 'IPV-1', 'Hib-1', 'PCV-1', 'Rota-1', 'Hep B-2'], status: 'done' },
  { age: '10 weeks', vaccines: ['DPT-2', 'OPV-2', 'IPV-2', 'Hib-2', 'PCV-2', 'Rota-2'], status: 'done' },
  { age: '14 weeks', vaccines: ['DPT-3', 'OPV-3', 'IPV-3', 'Hib-3', 'PCV-3', 'Rota-3'], status: 'done' },
  { age: '6 months', vaccines: ['Hep B-3', 'Influenza-1'], status: 'done' },
  { age: '9 months', vaccines: ['MCV-1 (Measles)', 'JE-1'], status: 'upcoming' },
  { age: '12 months', vaccines: ['Hepatitis A-1', 'MMR-1', 'Varicella-1', 'PCV Booster'], status: 'upcoming' },
  { age: '15 months', vaccines: ['MMR-2', 'Varicella-2', 'DPT Booster-1'], status: 'upcoming' },
  { age: '18 months', vaccines: ['Hepatitis A-2', 'IPV Booster'], status: 'upcoming' },
  { age: '2 years', vaccines: ['Typhoid (TCV)', 'Meningococcal'], status: 'upcoming' },
  { age: '4-6 years', vaccines: ['DPT Booster-2', 'IPV Booster-2', 'MMR Booster'], status: 'upcoming' },
]

const CITY_CENTERS = {
  'Delhi': ['AIIMS Vaccine OPD — 011-2659-3308', 'Safdarjung Hospital OPD', 'MCD Health Centers (Free NIS)', 'Apollo Hospitals Vaccination'],
  'Mumbai': ['KEM Hospital Vaccine Center', 'Lilavati Hospital', 'BMC Health Posts (Free)', 'Nanavati Hospital'],
  'Bangalore': ['NIMHANS Vaccine Center', 'Manipal Hospital', 'BBMP Health Centers (Free)', 'Apollo Spectra'],
  'Chennai': ['Government General Hospital', 'Apollo Hospitals', 'CMCH Vaccine OPD', 'GH Chennai'],
  'Hyderabad': ['Gandhi Hospital (Free)', 'Apollo Hospitals', 'NIMS Hospital', 'Care Hospitals'],
}

export default function VaccinationTracker() {
  const [tab, setTab] = useState('ai')
  const [markedDone, setMarkedDone] = useState(new Set())
  const [expandedVax, setExpandedVax] = useState(null)
  const [age, setAge] = useState(30)
  const [city, setCity] = useState('Delhi')
  const [reminderEmail, setReminderEmail] = useState('')
  const [reminderSet, setReminderSet] = useState(false)
  const [aiSchedule, setAiSchedule] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)

  const fetchSchedule = async (currentAge) => {
    setAiLoading(true)
    try {
      const res = await getVaccineSchedule(currentAge, 'all', 'India')
      setAiSchedule(res)
    } catch (err) {
      console.warn("Failed to fetch vaccine schedule:", err)
    } finally {
      setAiLoading(false)
    }
  }

  useEffect(() => {
    fetchSchedule(age)
  }, [age])

  const toggleDone = (name) => {
    setMarkedDone(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  const getStatus = (v) => markedDone.has(v.name) ? 'done' : v.status
  const filtered = ALL_VACCINES.filter(v => tab === 'all' || v.ageGroup === tab || v.ageGroup === 'all')
  const overdueCount = filtered.filter(v => getStatus(v) === 'overdue').length
  const upcomingCount = filtered.filter(v => getStatus(v) === 'upcoming').length
  const doneCount = filtered.filter(v => getStatus(v) === 'done').length

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
              <span className="gradient-text">Vaccination Tracker</span>
            </h1>
            <p className="text-muted">India NIS schedule tracking • Mark vaccines done • Set reminders</p>
          </div>

          {/* Age input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <User size={16} style={{ color: 'var(--teal)' }} />
            <span className="text-muted" style={{ fontSize: '0.82rem' }}>Age:</span>
            <input type="number" value={age} onChange={e => setAge(Number(e.target.value))}
              className="input-glass" style={{ width: 70 }} min={0} max={100} />
          </div>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Completed', count: doneCount, color: '#00E676' },
            { label: 'Upcoming', count: upcomingCount, color: '#00B4D8' },
            { label: 'Overdue', count: overdueCount, color: '#FF3B4E' },
          ].map(({ label, count, color }) => (
            <div key={label} className="glass" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--gray)', fontSize: '0.85rem' }}>{label}</span>
              <span className="font-head" style={{ color, fontSize: '1.6rem', textShadow: `0 0 10px ${color}50` }}>{count}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
          <div>
            {/* Tab Filter */}
            <div className="tab-switch" style={{ marginBottom: 16 }}>
              {[['ai', '🤖 AI Personalized'], ['adult', 'Adults'], ['child', 'Children (NIS)'], ['teen', 'Teens'], ['senior', 'Seniors 65+'], ['all', 'All']].map(([val, label]) => (
                <button key={val} className={`tab-btn ${tab === val ? 'active' : ''}`} onClick={() => setTab(val)}>{label}</button>
              ))}
            </div>

            {/* Vaccine List */}
            {tab === 'ai' ? (
              aiLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0', gap: 12 }}>
                  <Loader className="spin-fast" size={24} style={{ color: 'var(--teal)' }} />
                  <p style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>Fetching dynamic schedule...</p>
                </div>
              ) : aiSchedule ? (
                <div style={{ display: 'grid', gap: 16 }}>
                  {/* Due Now */}
                  <div>
                    <p className="section-label" style={{ marginBottom: 8, color: '#FF3B4E' }}>🚨 DUE NOW / RECOMMENDED</p>
                    {aiSchedule.due_now?.length > 0 ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {aiSchedule.due_now.map((v, i) => (
                          <div key={i} className="glass" style={{ padding: 14 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <strong style={{ fontSize: '0.88rem' }}>{v.vaccine}</strong>
                              <span className="badge badge-critical" style={{ fontSize: '0.65rem' }}>{v.dose || 'Recommended'}</span>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--gray-light)', lineHeight: 1.4 }}>{v.reason}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.8rem', color: 'var(--gray)', paddingLeft: 8 }}>No vaccines currently overdue.</p>
                    )}
                  </div>

                  {/* Upcoming */}
                  <div>
                    <p className="section-label" style={{ marginBottom: 8, color: '#00B4D8' }}>📅 UPCOMING (6 MONTHS)</p>
                    {aiSchedule.upcoming_6_months?.length > 0 ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {aiSchedule.upcoming_6_months.map((v, i) => (
                          <div key={i} className="glass" style={{ padding: 14 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <strong style={{ fontSize: '0.88rem' }}>{v.vaccine}</strong>
                              <span className="font-mono text-muted" style={{ fontSize: '0.72rem' }}>{v.due_date}</span>
                            </div>
                            {v.note && <p style={{ fontSize: '0.78rem', color: 'var(--gray-light)' }}>{v.note}</p>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.8rem', color: 'var(--gray)', paddingLeft: 8 }}>No upcoming vaccines in the next 6 months.</p>
                    )}
                  </div>

                  {/* Special Recommendations */}
                  {aiSchedule.special_recommendations?.length > 0 && (
                    <div className="glass" style={{ padding: 16, borderLeft: '3px solid var(--teal)' }}>
                      <p className="section-label" style={{ marginBottom: 8, color: 'var(--teal)' }}>💡 SPECIAL PROFILE RECOMMENDATIONS</p>
                      {aiSchedule.special_recommendations.map((r, i) => (
                        <p key={i} style={{ fontSize: '0.8rem', color: 'var(--gray-light)', marginBottom: 4 }}>• {r}</p>
                      ))}
                    </div>
                  )}

                  {/* Free Government Center vaccines */}
                  {aiSchedule.free_government?.length > 0 && (
                    <div className="glass" style={{ padding: 16, borderLeft: '3px solid #00E676' }}>
                      <p className="section-label" style={{ marginBottom: 8, color: '#00E676' }}>🇮🇳 FREE GOVT SCHEME (NIS/INDIA)</p>
                      {aiSchedule.free_government.map((g, i) => (
                        <p key={i} style={{ fontSize: '0.8rem', color: 'var(--gray-light)', marginBottom: 4 }}>• {g}</p>
                      ))}
                    </div>
                  )}
                  
                  <div className="disclaimer" style={{ marginTop: 8 }}>{aiSchedule.disclaimer}</div>
                </div>
              ) : (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--gray)', fontSize: '0.82rem' }}>
                  Failed to load AI Recommendations. Please try another tab.
                </div>
              )
            ) : tab === 'child' ? (
              /* Baby/NIS Schedule */
              <div style={{ display: 'grid', gap: 10 }}>
                <p className="section-label" style={{ marginBottom: 4 }}>INDIA NATIONAL IMMUNIZATION SCHEDULE (NIS)</p>
                {BABY_VACCINES.map((row, i) => {
                  const cfg = STATUS_CONFIG[row.status]
                  const Icon = cfg.Icon
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                      className="glass" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 70, flexShrink: 0 }}>
                        <span className="font-head" style={{ fontSize: '0.78rem', color: cfg.color }}>{row.age}</span>
                      </div>
                      <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {row.vaccines.map((v, j) => (
                          <span key={j} className="badge badge-info" style={{ fontSize: '0.65rem' }}>{v}</span>
                        ))}
                      </div>
                      <Icon size={16} style={{ color: cfg.color, flexShrink: 0 }} />
                    </motion.div>
                  )
                })}
              </div>
            ) : (
              /* Adult/other vaccines */
              <div style={{ display: 'grid', gap: 10 }}>
                {filtered.map((v, i) => {
                  const status = getStatus(v)
                  const cfg = STATUS_CONFIG[status]
                  const Icon = cfg.Icon
                  const isOpen = expandedVax === v.name
                  return (
                    <motion.div key={v.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      className="glass" style={{ overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px' }}>
                        <span style={{ fontSize: '1.4rem', flexShrink: 0 }}>{v.emoji}</span>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ fontFamily: 'var(--font-head)', fontSize: '0.88rem', marginBottom: 2 }}>{v.name}</h3>
                          <p className="text-muted" style={{ fontSize: '0.72rem' }}>{v.ages}</p>
                        </div>
                        <div style={{ textAlign: 'right', marginRight: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'flex-end', marginBottom: 2 }}>
                            <Icon size={13} style={{ color: cfg.color }} />
                            <span style={{ color: cfg.color, fontSize: '0.78rem', fontFamily: 'var(--font-head)' }}>{cfg.label}</span>
                          </div>
                          <span className="font-mono text-muted" style={{ fontSize: '0.68rem' }}>{v.due}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {status !== 'done' && (
                            <button onClick={() => toggleDone(v.name)}
                              style={{
                                background: 'rgba(0,230,118,0.12)', border: '1px solid rgba(0,230,118,0.3)',
                                borderRadius: 7, padding: '5px 10px', cursor: 'pointer', color: '#00E676',
                                fontSize: '0.7rem', fontFamily: 'var(--font-head)', whiteSpace: 'nowrap',
                              }}>
                              ✓ Done
                            </button>
                          )}
                          <button onClick={() => setExpandedVax(isOpen ? null : v.name)}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--gray)', padding: 4 }}>
                            {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </button>
                        </div>
                      </div>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                            <div style={{ padding: '0 18px 14px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                              <p style={{ fontSize: '0.82rem', color: 'var(--gray)', marginTop: 10, lineHeight: 1.6 }}>{v.info}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Reminder Setup */}
            <div className="glass" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Bell size={16} style={{ color: 'var(--teal)' }} />
                <h3 className="font-head" style={{ fontSize: '0.88rem' }}>Set Vaccine Reminder</h3>
              </div>
              <input type="email" className="input-glass" value={reminderEmail}
                onChange={e => setReminderEmail(e.target.value)}
                placeholder="your@email.com" style={{ marginBottom: 10 }} />
              <button className="btn-primary" style={{ width: '100%', fontSize: '0.82rem' }}
                onClick={() => setReminderSet(true)} disabled={!reminderEmail.includes('@')}>
                {reminderSet ? '✓ Reminder Set!' : 'Set Email Reminders'}
              </button>
              {reminderSet && <p style={{ fontSize: '0.75rem', color: 'var(--teal)', marginTop: 8, textAlign: 'center' }}>
                You'll be reminded before each upcoming vaccine
              </p>}
            </div>

            {/* Vaccination Centers */}
            <div className="glass" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <MapPin size={16} style={{ color: 'var(--teal)' }} />
                <h3 className="font-head" style={{ fontSize: '0.88rem' }}>Vaccine Centers</h3>
              </div>
              <select className="input-glass" value={city} onChange={e => setCity(e.target.value)} style={{ marginBottom: 12 }}>
                {Object.keys(CITY_CENTERS).map(c => <option key={c}>{c}</option>)}
              </select>
              {(CITY_CENTERS[city] || []).map((center, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 7 }}>
                  <span style={{ color: 'var(--teal)', fontSize: '0.7rem', marginTop: 2 }}>●</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--gray)', lineHeight: 1.5 }}>{center}</span>
                </div>
              ))}
              <a href="https://cowin.gov.in" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'block', marginTop: 10 }}>
                <button className="btn-ghost btn-sm" style={{ width: '100%' }}>
                  CoWIN Portal →
                </button>
              </a>
            </div>

            {/* Calendar */}
            <div className="glass" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Calendar size={16} style={{ color: '#FFB74D' }} />
                <h3 className="font-head" style={{ fontSize: '0.88rem' }}>Quick Schedule</h3>
              </div>
              {[
                { label: 'COVID Booster', date: 'Overdue', color: '#FF3B4E' },
                { label: 'Flu Shot', date: 'Oct 2025', color: '#FFB74D' },
                { label: 'Typhoid', date: 'Jul 2025', color: '#00B4D8' },
              ].map(({ label, date, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ fontSize: '0.8rem' }}>{label}</span>
                  <span className="font-mono" style={{ fontSize: '0.78rem', color }}>{date}</span>
                </div>
              ))}
            </div>

            <div className="disclaimer" style={{ fontSize: '0.75rem' }}>
              ⚠️ Government health centers offer NIS vaccines FREE. Jan Aushadhi centers also provide low-cost vaccines.
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
