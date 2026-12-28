import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { Stethoscope, MapPin, Star, Phone, ExternalLink, Search, Filter, Video } from 'lucide-react'

const SPECIALISTS = [
  { condition: 'Heart / Hypertension / Chest Pain',   specialist: 'Cardiologist',          icon: '❤️',  color: '#FF3B4E' },
  { condition: 'Diabetes / Thyroid / Hormone Issues', specialist: 'Endocrinologist',        icon: '🔬',  color: '#00D4AA' },
  { condition: 'Kidney / High Creatinine / CKD',      specialist: 'Nephrologist',           icon: '🫘',  color: '#7B61FF' },
  { condition: 'Liver / LFT Abnormal / Jaundice',     specialist: 'Hepatologist',           icon: '🫁',  color: '#FFB74D' },
  { condition: 'Mental Health / Depression / Anxiety', specialist: 'Psychiatrist',           icon: '🧠',  color: '#FF6B9D' },
  { condition: 'Breathing / Asthma / Lung Disease',   specialist: 'Pulmonologist',          icon: '💨',  color: '#00B4D8' },
  { condition: 'Joint Pain / Arthritis / Lupus',      specialist: 'Rheumatologist',         icon: '🦴',  color: '#FFB74D' },
  { condition: "Children's Health (< 18 years)",      specialist: 'Pediatrician',           icon: '👶',  color: '#00E676' },
  { condition: 'Skin Issues / Rash / Hair Loss',      specialist: 'Dermatologist',          icon: '🧴',  color: '#FF8C00' },
  { condition: 'Eye Problems / Blurry Vision',        specialist: 'Ophthalmologist',        icon: '👁️', color: '#00B4D8' },
  { condition: 'Ear / Nose / Throat Issues',         specialist: 'ENT Specialist',         icon: '👂',  color: '#00D4AA' },
  { condition: 'Women\'s Health / PCOS / Pregnancy',  specialist: 'Gynecologist / OB-GYN', icon: '🤰',  color: '#FF6B9D' },
  { condition: 'Nervousness / Paralysis / Epilepsy', specialist: 'Neurologist',            icon: '⚡',  color: '#7B61FF' },
  { condition: 'Cancer Screening / Oncology',        specialist: 'Oncologist',             icon: '🎗️', color: '#FF3B4E' },
  { condition: 'Bone / Fracture / Spine',            specialist: 'Orthopedist',            icon: '🦷',  color: '#FFB74D' },
]

const CITIES = ['Delhi', 'Mumbai', 'Bangalore', 'Chennai', 'Hyderabad', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow']

const CGHS_RATES = {
  'Cardiologist': '₹300 (CGHS) / ₹800-2000 (Private)',
  'Endocrinologist': '₹250 (CGHS) / ₹600-1500 (Private)',
  'Nephrologist': '₹300 (CGHS) / ₹800-2000 (Private)',
  'Dermatologist': '₹200 (CGHS) / ₹500-1200 (Private)',
}

const TELEMEDICINE = [
  { name: 'Apollo 24/7', url: 'https://apollo247.com', color: '#00B4D8', desc: '24hr online doctors', phone: '1860-500-1066' },
  { name: 'Practo', url: 'https://practo.com', color: '#00D4AA', desc: 'Book & video consult', phone: '1800-3128-888' },
  { name: 'DocsApp', url: 'https://docsapp.in', color: '#7B61FF', desc: 'Chat with specialists', phone: null },
  { name: 'mFine', url: 'https://www.mfine.co', color: '#FF6B9D', desc: 'Hospital-grade care', phone: null },
  { name: 'Tata Health', url: 'https://tatahealth.com', color: '#FFB74D', desc: 'All-in-one health', phone: null },
]

const GOVT_RESOURCES = [
  { name: 'AIIMS Delhi OPD',       number: '011-26593308', free: true },
  { name: 'Jan Aushadhi Helpline', number: '1800-180-8080', free: true },
  { name: 'National Health Helpline', number: '104', free: true },
  { name: 'Apollo 24/7',           number: '1860-500-1066', free: false },
  { name: 'Fortis Helpline',       number: '1800-102-6464', free: false },
  { name: 'Max Healthcare',        number: '011-40550000', free: false },
]

export default function DoctorFinder() {
  const [city, setCity] = useState('Delhi')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('specialist')

  const filtered = SPECIALISTS.filter(s =>
    s.condition.toLowerCase().includes(search.toLowerCase()) ||
    s.specialist.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Doctor Finder</span>
          </h1>
          <p className="text-muted">Find the right specialist instantly — book in-person or teleconsult from home.</p>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray)' }} />
            <input className="input-glass" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by condition or specialist..." style={{ paddingLeft: 38 }} />
          </div>
          <select className="input-glass" value={city} onChange={e => setCity(e.target.value)} style={{ width: 160 }}>
            {CITIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>

        {/* Tabs */}
        <div className="tab-switch" style={{ marginBottom: 20 }}>
          <button className={`tab-btn ${tab === 'specialist' ? 'active' : ''}`} onClick={() => setTab('specialist')}>
            🔍 Find Specialist
          </button>
          <button className={`tab-btn ${tab === 'tele' ? 'active' : ''}`} onClick={() => setTab('tele')}>
            📱 Teleconsult
          </button>
          <button className={`tab-btn ${tab === 'govt' ? 'active' : ''}`} onClick={() => setTab('govt')}>
            🏥 Govt Resources
          </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === 'specialist' && (
            <motion.div key="specialist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
                {filtered.map((s, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                    className="glass" style={{ padding: 18, position: 'relative', overflow: 'hidden' }}>
                    <div className="accent-top" style={{ background: `linear-gradient(90deg, ${s.color}, transparent)` }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <p className="text-muted" style={{ fontSize: '0.72rem', marginBottom: 4 }}>{s.condition}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: '1.2rem' }}>{s.icon}</span>
                          <h3 className="font-head" style={{ color: s.color, fontSize: '0.95rem' }}>{s.specialist}</h3>
                        </div>
                        {CGHS_RATES[s.specialist] && (
                          <p className="text-muted" style={{ fontSize: '0.68rem', marginTop: 4 }}>💰 {CGHS_RATES[s.specialist]}</p>
                        )}
                      </div>
                      <Stethoscope size={16} style={{ color: s.color, flexShrink: 0 }} />
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {tab === 'tele' && (
            <motion.div key="tele" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
                {TELEMEDICINE.map((t, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="glass card-hover-lift" style={{ padding: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: `${t.color}18`, border: `1px solid ${t.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Video size={20} style={{ color: t.color }} />
                      </div>
                      <div>
                        <h3 className="font-head" style={{ color: t.color, fontSize: '0.95rem' }}>{t.name}</h3>
                        <p className="text-muted" style={{ fontSize: '0.75rem' }}>{t.desc}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <a href={t.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', flex: 1 }}>
                        <button className="btn-primary btn-sm" style={{ width: '100%' }}>Book Consult</button>
                      </a>
                      {t.phone && (
                        <a href={`tel:${t.phone}`} style={{ textDecoration: 'none' }}>
                          <button className="btn-ghost btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} />
                          </button>
                        </a>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
              <div className="disclaimer" style={{ marginTop: 16 }}>
                ⚠️ Teleconsult is NOT for emergencies. For emergencies, call 108.
              </div>
            </motion.div>
          )}

          {tab === 'govt' && (
            <motion.div key="govt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14, marginBottom: 20 }}>
                {GOVT_RESOURCES.map((h, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="glass" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <h4 className="font-head" style={{ fontSize: '0.88rem' }}>{h.name}</h4>
                      {h.free && <span className="badge badge-normal" style={{ fontSize: '0.6rem' }}>FREE</span>}
                    </div>
                    <a href={`tel:${h.number}`} style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: 'var(--teal)' }}>
                      <Phone size={14} />
                      <span className="font-mono" style={{ fontSize: '0.95rem' }}>{h.number}</span>
                    </a>
                  </motion.div>
                ))}
              </div>
              <div className="glass" style={{ padding: 20 }}>
                <h3 className="font-head" style={{ fontSize: '0.92rem', marginBottom: 12 }}>💡 Pro Tips</h3>
                {[
                  'CGHS beneficiaries get free specialist consultations at empanelled hospitals',
                  'Ayushman Bharat (PMJAY) covers ₹5 lakh/year for 10 crore families',
                  'Jan Arogya Clinics in Delhi, Mumbai offer ₹5 consultation + free medicines',
                  'AIIMS has NRI quota for online video consultation at low cost',
                ].map((tip, i) => <p key={i} style={{ fontSize: '0.82rem', color: 'var(--gray)', marginBottom: 6 }}>💡 {tip}</p>)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AppLayout>
  )
}
