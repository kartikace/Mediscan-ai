import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { getDailyBriefing } from '../lib/api'
import { 
  Newspaper, Syringe, MapPin, Lightbulb, Calendar, 
  ChevronRight, AlertCircle, CheckCircle, 
  Wind, Thermometer, Loader
} from 'lucide-react'
import toast from 'react-hot-toast'

const SEVERITY_COLORS = {
  high: '#FF3B4E',
  moderate: '#FFB74D',
  info: '#00B4D8',
  urgent: '#FF3B4E',
  medium: '#FFB74D',
  low: '#00E676'
}

export default function DailyBriefing() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBriefing = async () => {
      try {
        const res = await getDailyBriefing()
        setData(res)
      } catch (error) {
        console.error(error)
        toast.error('Failed to load daily briefing')
      } finally {
        setLoading(false)
      }
    }
    fetchBriefing()
  }, [])

  if (loading) {
    return (
      <AppLayout>
        <div style={{ height: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          <Loader size={40} className="spin-fast" style={{ color: 'var(--teal)' }} />
          <p className="text-muted" style={{ fontSize: '1rem' }}>Preparing your personalized health briefing...</p>
        </div>
      </AppLayout>
    )
  }

  if (!data) return null

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        
        {/* Header Section */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
            <div>
              <h1 className="font-head" style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: 4 }}>
                Good Morning, <span className="gradient-text">MediScan AI</span>
              </h1>
              <p className="text-muted" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={16} /> {data.date}
              </p>
            </div>
            <div className="glass" style={{ padding: '10px 18px', borderRadius: 12, border: '1px solid rgba(0,180,216,0.2)' }}>
              <p style={{ fontSize: '0.75rem', color: '#00B4D8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Health Status</p>
              <p style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--foreground)' }}>All Clear</p>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24 }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            
            {/* News Section */}
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <Newspaper size={20} style={{ color: 'var(--teal)' }} />
                <h3 className="font-head" style={{ fontSize: '1.2rem' }}>Health News & Research</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {data.news?.map((item, i) => (
                  <motion.div 
                    key={i} 
                    whileHover={{ x: 4 }}
                    className="glass card-hover" 
                    style={{ padding: 20, cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.4, color: 'var(--foreground)', flex: 1 }}>{item.headline}</h4>
                      <span style={{ fontSize: '0.7rem', padding: '4px 8px', borderRadius: 4, background: 'rgba(0,180,216,0.1)', color: '#00B4D8', fontWeight: 600, marginLeft: 12 }}>
                        {item.source}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--gray-light)', marginBottom: 12, lineHeight: 1.6 }}>{item.summary}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--teal)', fontWeight: 500, padding: '8px 12px', background: 'rgba(20,184,166,0.05)', borderRadius: 8 }}>
                      <CheckCircle size={14} />
                      <span>{item.relevance}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Daily Tip Section */}
            <section>
              <div className="glass" style={{ 
                padding: 24, 
                background: 'linear-gradient(135deg, rgba(20,184,166,0.1) 0%, rgba(0,180,216,0.1) 100%)',
                border: '1px solid rgba(20,184,166,0.2)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{ position: 'absolute', top: -20, right: -20, opacity: 0.1 }}>
                  <Lightbulb size={120} color="var(--teal)" />
                </div>
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <Lightbulb size={20} style={{ color: 'var(--teal)' }} />
                    <h3 className="font-head" style={{ fontSize: '1.1rem', color: 'var(--teal)' }}>Daily Health Tip</h3>
                  </div>
                  <p style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--foreground)', marginBottom: 8 }}>{data.daily_tip?.tip}</p>
                  <p style={{ fontSize: '0.95rem', color: 'var(--gray-light)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ChevronRight size={16} /> {data.daily_tip?.actionable_step}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            
            {/* Regional Alerts */}
            <section>
              <div className="glass" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <MapPin size={18} style={{ color: 'var(--teal)' }} />
                  <h3 className="font-head" style={{ fontSize: '1rem' }}>Regional Health Alerts</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {data.regional_alerts?.map((alert, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.4)', border: `1px solid ${SEVERITY_COLORS[alert.severity] || '#00B4D8'}30` }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: `${SEVERITY_COLORS[alert.severity] || '#00B4D8'}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {alert.type === 'AQI' ? <Wind size={18} color={SEVERITY_COLORS[alert.severity] || '#00B4D8'} /> : 
                         alert.type === 'Weather' ? <Thermometer size={18} color={SEVERITY_COLORS[alert.severity] || '#00B4D8'} /> :
                         <AlertCircle size={18} color={SEVERITY_COLORS[alert.severity] || '#00B4D8'} />}
                      </div>
                      <div>
                        <p style={{ fontSize: '0.85rem', fontWeight: 600, color: SEVERITY_COLORS[alert.severity] || '#00B4D8', marginBottom: 2 }}>{alert.type} Alert • {alert.location}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--gray-light)', lineHeight: 1.4 }}>{alert.alert}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Vaccine Alerts */}
            <section>
              <div className="glass" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Syringe size={18} style={{ color: 'var(--teal)' }} />
                  <h3 className="font-head" style={{ fontSize: '1rem' }}>Vaccine Alerts</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {data.vaccines?.map((v, i) => (
                    <div key={i} style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.4)', border: '1px solid rgba(0,0,0,0.05)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                        <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--foreground)' }}>{v.vaccine}</p>
                        <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', padding: '2px 6px', borderRadius: 4, background: `${SEVERITY_COLORS[v.urgency] || '#00B4D8'}15`, color: SEVERITY_COLORS[v.urgency] || '#00B4D8' }}>
                          {v.urgency}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--gray-light)', marginBottom: 6 }}>{v.for_who}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
                        <span style={{ color: 'var(--gray)' }}>Due: <strong style={{ color: 'var(--foreground)' }}>{v.due_window}</strong></span>
                        <span style={{ color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 3 }}>
                          <MapPin size={10} /> {v.where}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Weekly Outlook (Mondays Only) */}
            {data.is_monday && data.weekly_outlook?.length > 0 && (
              <section>
                <div className="glass" style={{ padding: 20, borderLeft: '4px solid var(--teal)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <Calendar size={18} style={{ color: 'var(--teal)' }} />
                    <h3 className="font-head" style={{ fontSize: '1rem' }}>Weekly Health Outlook</h3>
                  </div>
                  <ul style={{ padding: 0, margin: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {data.weekly_outlook.map((item, i) => (
                      <li key={i} style={{ display: 'flex', gap: 10, fontSize: '0.82rem', color: 'var(--gray-light)', lineHeight: 1.4 }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--teal)', marginTop: 6, flexShrink: 0 }} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

          </div>

        </div>

        {/* Footer Disclaimer */}
        <div style={{ marginTop: 40, textAlign: 'center', padding: '20px 0', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
          <p className="text-muted" style={{ fontSize: '0.75rem', maxWidth: 600, margin: '0 auto' }}>
            Disclaimer: This briefing is generated by AI for informational purposes. 
            Information is based on general health guidelines and publicly available data. 
            Always consult a healthcare professional for medical decisions.
          </p>
        </div>

      </motion.div>
    </AppLayout>
  )
}
