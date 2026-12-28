import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { Clock, Plus, X, Bell, Pill, MessageCircle, Send, Loader, Trash2, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Reminders() {
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newRem, setNewRem] = useState({ medicine_name: '', dosage: '', time: '09:00', frequency: 'Daily', purpose: '' })
  
  // AI Counselor State
  const [aiMedicine, setAiMedicine] = useState('')
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiReply, setAiReply] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  const API_BASE = ''

  useEffect(() => {
    fetchReminders()
  }, [])

  const fetchReminders = async () => {
    setLoading(true)
    const token = localStorage.getItem('mediscan_token')
    try {
      const resp = await fetch(`${API_BASE}/api/reminders/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await resp.json()
      if (Array.isArray(data)) {
        setReminders(data)
      } else {
        console.error('Expected array of reminders, got:', data)
        setReminders([])
      }
    } catch (err) {
      toast.error('Failed to load reminders')
    } finally {
      setLoading(false)
    }
  }

  const addReminder = async () => {
    if (!newRem.medicine_name || !newRem.time) return
    const token = localStorage.getItem('mediscan_token')
    try {
      const resp = await fetch(`${API_BASE}/api/reminders/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newRem)
      })
      if (resp.ok) {
        toast.success('Reminder set!')
        setShowAdd(false)
        fetchReminders()
      }
    } catch (err) {
      toast.error('Could not save reminder')
    }
  }

  const deleteReminder = async (id) => {
    const token = localStorage.getItem('mediscan_token')
    try {
      await fetch(`${API_BASE}/api/reminders/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      setReminders(prev => prev.filter(r => r.id !== id))
      toast.success('Reminder removed')
    } catch (err) {
      toast.error('Delete failed')
    }
  }

  const askAI = async () => {
    if (!aiQuestion || !aiMedicine) return
    setAiLoading(true)
    const token = localStorage.getItem('mediscan_token')
    try {
      const resp = await fetch(`${API_BASE}/api/reminders/ask-ai?medicine_name=${aiMedicine}&question=${aiQuestion}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await resp.json()
      setAiReply(data.reply)
    } catch (err) {
      toast.error('AI unreachable')
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
              <span className="gradient-text">Smart Reminders</span>
            </h1>
            <p className="text-muted">AI-powered medication tracking and safety counselor.</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={18} /> Set Reminder
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
          {/* Reminders List */}
          <div className="glass" style={{ padding: 24 }}>
            <h2 className="font-head" style={{ fontSize: '1.1rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Clock size={20} className="text-teal" /> Active Medication
            </h2>

            {loading ? (
              <div style={{ textAlign: 'center', padding: 40 }}><Loader className="spin" /></div>
            ) : reminders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, border: '1px dashed var(--glass-border)', borderRadius: 16 }}>
                <Bell size={40} style={{ color: 'var(--gray)', opacity: 0.3, marginBottom: 12 }} />
                <p className="text-muted">No reminders set yet. Keep your health on track!</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {reminders.map((r, i) => (
                  <motion.div key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    className="glass-hover" style={{ padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(0,212,170,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Pill size={24} className="text-teal" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 className="font-head" style={{ fontSize: '1rem', marginBottom: 2 }}>{r.medicine_name}</h3>
                      <p className="text-muted" style={{ fontSize: '0.8rem' }}>{r.dosage} • {r.frequency} at <span className="text-teal">{r.time}</span></p>
                    </div>
                    <button onClick={() => { setAiMedicine(r.medicine_name); setAiQuestion('What is the purpose of this medicine?'); askAI() }}
                      className="btn-ghost btn-sm" style={{ padding: '8px 12px' }}>
                      <MessageCircle size={14} /> AI Info
                    </button>
                    <button onClick={() => deleteReminder(r.id)} style={{ color: 'var(--red)', opacity: 0.6, background: 'transparent', border: 'none', cursor: 'pointer' }}>
                      <Trash2 size={16} />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* AI Counselor Sidebar */}
          <div className="glass" style={{ padding: 20, background: 'rgba(0,212,170,0.03)' }}>
            <h2 className="font-head" style={{ fontSize: '1rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageCircle size={18} className="text-teal" /> AI Counselor
            </h2>
            
            <div style={{ marginBottom: 12 }}>
              <input className="input-glass" value={aiMedicine} onChange={e => setAiMedicine(e.target.value)} placeholder="Medicine Name" style={{ marginBottom: 8, fontSize: '0.85rem' }} />
              <textarea className="input-glass" value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} placeholder="Ask about side effects, usage, or missed dose..." style={{ fontSize: '0.85rem', height: 80, resize: 'none' }} />
            </div>
            
            <button className="btn-primary" onClick={askAI} disabled={aiLoading} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: '0.85rem' }}>
              {aiLoading ? <Loader size={14} className="spin" /> : <><Send size={14} /> Ask AI</>}
            </button>

            <AnimatePresence>
              {aiReply && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} 
                  style={{ marginTop: 16, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', fontSize: '0.82rem', lineHeight: 1.6, color: 'var(--gray-light)' }}>
                  {aiReply}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Add Reminder Modal */}
      <AnimatePresence>
        {showAdd && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="glass" style={{ width: '100%', maxWidth: 400, padding: 28, position: 'relative' }}>
              <button onClick={() => setShowAdd(false)} style={{ position: 'absolute', top: 16, right: 16, background: 'transparent', border: 'none', color: 'var(--gray)', cursor: 'pointer' }}><X size={20} /></button>
              
              <h2 className="font-head" style={{ fontSize: '1.4rem', marginBottom: 20 }}>Set Reminder</h2>
              
              <div style={{ display: 'grid', gap: 16 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 6, display: 'block' }}>MEDICINE NAME</label>
                  <input className="input-glass" value={newRem.medicine_name} onChange={e => setNewRem({...newRem, medicine_name: e.target.value})} placeholder="e.g. Paracetamol" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 6, display: 'block' }}>DOSAGE</label>
                    <input className="input-glass" value={newRem.dosage} onChange={e => setNewRem({...newRem, dosage: e.target.value})} placeholder="e.g. 500mg" />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 6, display: 'block' }}>TIME</label>
                    <input type="time" className="input-glass" value={newRem.time} onChange={e => setNewRem({...newRem, time: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 6, display: 'block' }}>FREQUENCY</label>
                  <select className="input-glass" value={newRem.frequency} onChange={e => setNewRem({...newRem, frequency: e.target.value})}>
                    <option>Daily</option>
                    <option>Twice a day</option>
                    <option>Weekly</option>
                    <option>As needed (PRN)</option>
                  </select>
                </div>
                <button className="btn-primary" onClick={addReminder} style={{ marginTop: 8, padding: 14 }}>
                  Save Reminder
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppLayout>
  )
}
