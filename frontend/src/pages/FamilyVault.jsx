import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import HealthRing from '../components/features/HealthRing'
import { Users, Plus, X, FileText, TrendingUp, AlertTriangle, Heart, ChevronRight, Loader, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

const AVATARS = ['👤', '👩', '👨', '👧', '👦', '👵', '👴', '🧒']

const DEFAULT_MEMBERS = []

// Removed hardcoded demo insights to use dynamic AI insights instead.

function MemberCard({ member, isActive, onClick, onRemove }) {
  const [hovered, setHovered] = useState(false)
  const canDelete = member.fromDb || member.fromLocal

  return (
    <motion.div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ position: 'relative' }}>
      <motion.button
        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
        onClick={onClick}
        style={{
          background: isActive ? 'rgba(0,212,170,0.12)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${isActive ? 'rgba(0,212,170,0.4)' : 'var(--glass-border)'}`,
          borderRadius: 14, padding: '14px 16px', cursor: 'pointer',
          textAlign: 'left', width: '100%', transition: 'all 0.2s',
        }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <div style={{ fontSize: '1.8rem' }}>{member.emoji}</div>
          <div style={{ flex: 1 }}>
            <div className="font-head" style={{ fontSize: '0.92rem', color: isActive ? 'var(--teal)' : 'var(--white)' }}>{member.name}</div>
            <div className="text-muted" style={{ fontSize: '0.72rem' }}>{member.relation} • Age {member.age}</div>
          </div>
          <HealthRing score={member.score} size={52} strokeWidth={5} />
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {(member.conditions || []).slice(0, 2).map((c, i) => (
            <span key={i} className="badge badge-high" style={{ fontSize: '0.6rem' }}>{c}</span>
          ))}
        </div>
      </motion.button>

      {/* Delete button — only for saved members */}
      <AnimatePresence>
        {hovered && canDelete && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={(e) => { e.stopPropagation(); onRemove(member) }}
            title="Remove member"
            style={{
              position: 'absolute', top: 8, right: 8,
              background: 'rgba(255,59,78,0.15)', border: '1px solid rgba(255,59,78,0.4)',
              borderRadius: 7, padding: '4px 6px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', color: '#FF3B4E',
            }}>
            <Trash2 size={13} />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function FamilyVault() {
  const [members, setMembers] = useState(DEFAULT_MEMBERS)
  const [activeMember, setActiveMember] = useState(0)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newMember, setNewMember] = useState({ name: '', age: '', relation: 'Spouse', emoji: '👤' })
  const [loadingMembers, setLoadingMembers] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  
  // Dynamic AI Insights
  const [insights, setInsights] = useState(null)
  const [loadingInsights, setLoadingInsights] = useState(false)

  useEffect(() => {
    loadFamilyMembers()
  }, [])

  // Refetch insights whenever members list changes
  useEffect(() => {
    if (members.length > 0) {
      loadInsights()
    } else {
      setInsights(null)
    }
  }, [members])

  const API_BASE = ''

  const loadInsights = async (membersList = members) => {
    if (membersList.length === 0) return
    setLoadingInsights(true)
    const token = localStorage.getItem('mediscan_token')

    if (!token) {
      setLoadingInsights(false)
      return
    }

    try {
      const response = await fetch(`${API_BASE}/api/family/insights`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ members: membersList.map(m => ({
          name: m.name,
          age: m.age,
          relation: m.relation,
          conditions: m.conditions || [],
          score: m.score || 75
        }))})
      })
      const data = await response.json()
      setInsights(data)
    } catch (err) {
      console.warn('Failed to load family insights:', err)
    } finally {
      setLoadingInsights(false)
    }
  }

  const loadFamilyMembers = async () => {
    setLoadingMembers(true)
    const token = localStorage.getItem('mediscan_token')

    try {
      const response = await fetch(`${API_BASE}/api/family/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (!response.ok) throw new Error('Failed to fetch')
      
      const data = await response.json()

      if (data && data.length > 0) {
        const dbMembers = data.map(row => ({
          id: row.id,
          name: row.name,
          age: row.age,
          emoji: row.emoji || '👤',
          relation: row.relation,
          score: row.score || 75,
          reports: row.reports || 0,
          conditions: row.conditions || [],
          alerts: row.alerts || [],
          lastReport: row.last_report || 'No reports yet',
          dimensions: row.dimensions || [70, 70, 70, 70, 70, 70, 70, 70],
          fromDb: true,
        }))
        setMembers(dbMembers)
      } else {
        setMembers([])
      }
    } catch (err) {
      console.warn('Error loading family members from backend, using defaults:', err)
      // Fallback to localStorage
      const saved = localStorage.getItem('mediscan_family_members')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          setMembers(parsed)
        } catch {}
      }
    } finally {
      setLoadingMembers(false)
    }
  }

  const addMember = async () => {
    if (!newMember.name.trim() || !newMember.age) return
    setSaving(true)

    const memberData = {
      name: newMember.name.trim(),
      age: Number(newMember.age),
      relation: newMember.relation,
      emoji: newMember.emoji,
      score: 75,
      reports: 0,
      conditions: [],
      alerts: [],
      last_report: 'No reports yet',
      dimensions: [70, 70, 70, 70, 70, 70, 70, 70],
    }

    const token = localStorage.getItem('mediscan_token')

    try {
      const response = await fetch(`${API_BASE}/api/family/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(memberData)
      })

      if (!response.ok) throw new Error('Failed to save')
      
      const data = await response.json()

      if (data && data.id) {
        const savedMember = {
          id: data.id,
          name: data.name,
          age: data.age,
          emoji: data.emoji || '👤',
          relation: data.relation,
          score: data.score || 75,
          reports: data.reports || 0,
          conditions: data.conditions || [],
          alerts: data.alerts || [],
          lastReport: data.last_report || 'No reports yet',
          dimensions: data.dimensions || [70, 70, 70, 70, 70, 70, 70, 70],
          fromDb: true,
        }
        setMembers(prev => [...prev, savedMember])
        toast.success(`${memberData.name} added successfully!`)
      }
    } catch (err) {
      console.warn('Backend save failed, saving to localStorage:', err)
      // Fallback to localStorage
      const localMember = {
        id: `local-${Date.now()}`,
        ...memberData,
        lastReport: memberData.last_report,
        fromLocal: true,
      }
      const saved = JSON.parse(localStorage.getItem('mediscan_family_members') || '[]')
      saved.push(localMember)
      localStorage.setItem('mediscan_family_members', JSON.stringify(saved))
      setMembers(prev => [...prev, localMember])
      toast.success(`${memberData.name} added (saved locally)`)
    } finally {
      setSaving(false)
      setNewMember({ name: '', age: '', relation: 'Spouse', emoji: '👤' })
      setShowAddForm(false)
    }
  }

  const removeMember = async (member) => {
    if (!confirmDelete || confirmDelete.id !== member.id) {
      setConfirmDelete(member)
      return
    }
    // Confirmed — proceed with delete
    setConfirmDelete(null)
    const token = localStorage.getItem('mediscan_token')

    try {
      if (member.fromDb) {
        const response = await fetch(`${API_BASE}/api/family/${member.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (!response.ok) throw new Error('Failed to delete')
      } else if (member.fromLocal) {
        const saved = JSON.parse(localStorage.getItem('mediscan_family_members') || '[]')
        const updated = saved.filter(m => m.id !== member.id)
        localStorage.setItem('mediscan_family_members', JSON.stringify(updated))
      }
      setMembers(prev => prev.filter(m => m.id !== member.id))
      setActiveMember(0)
      toast.success(`${member.name} removed`)
    } catch (err) {
      console.error('Delete error:', err)
      toast.error('Could not remove member')
    }
  }

  const member = members.length > 0 ? (members[activeMember] || members[0]) : null

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Family Health Vault</span>
          </h1>
          <p className="text-muted">Manage health records for your entire family — unified AI insights for everyone.</p>
        </div>

        <div className="family-vault-grid" style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20, marginBottom: 20 }}>

          {/* Member List */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="section-label">FAMILY MEMBERS ({members.length})</span>
              <button onClick={() => setShowAddForm(!showAddForm)}
                style={{ background: 'rgba(0,212,170,0.1)', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 7, padding: '5px 10px', cursor: 'pointer', color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontFamily: 'var(--font-head)' }}>
                <Plus size={13} /> Add
              </button>
            </div>

            {/* Add Form */}
            <AnimatePresence>
              {showAddForm && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="glass" style={{ padding: 16, marginBottom: 12, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {AVATARS.map(a => (
                      <button key={a} onClick={() => setNewMember(p => ({ ...p, emoji: a }))}
                        style={{ fontSize: '1.2rem', background: newMember.emoji === a ? 'rgba(0,212,170,0.2)' : 'transparent', border: '1px solid ' + (newMember.emoji === a ? 'rgba(0,212,170,0.5)' : 'transparent'), borderRadius: 8, padding: 4, cursor: 'pointer' }}>
                        {a}
                      </button>
                    ))}
                  </div>
                  <input className="input-glass" value={newMember.name} onChange={e => setNewMember(p => ({ ...p, name: e.target.value }))} placeholder="Name" style={{ marginBottom: 8 }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                    <input type="number" className="input-glass" value={newMember.age} onChange={e => setNewMember(p => ({ ...p, age: e.target.value }))} placeholder="Age" />
                    <select className="input-glass" value={newMember.relation} onChange={e => setNewMember(p => ({ ...p, relation: e.target.value }))}>
                      {['Spouse', 'Mother', 'Father', 'Son', 'Daughter', 'Grandparent', 'Sibling'].map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-primary" onClick={addMember} disabled={saving} style={{ flex: 1, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                      {saving ? <><Loader size={14} className="spin-fast" /> Saving...</> : 'Add Member'}
                    </button>
                    <button onClick={() => setShowAddForm(false)} style={{ background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', color: 'var(--gray)' }}><X size={14} /></button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {loadingMembers ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--gray)' }}>
                  <Loader size={20} className="spin-fast" style={{ marginBottom: 8 }} />
                  <p style={{ fontSize: '0.8rem' }}>Loading family...</p>
                </div>
              ) : (
                members.map((m, i) => (
                  <MemberCard
                    key={m.id} member={m}
                    isActive={activeMember === i}
                    onClick={() => { setActiveMember(i); setConfirmDelete(null) }}
                    onRemove={removeMember}
                  />
                ))
              )}
              {/* Confirm delete banner */}
              <AnimatePresence>
                {confirmDelete && (
                  <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    style={{ background: 'rgba(255,59,78,0.1)', border: '1px solid rgba(255,59,78,0.35)', borderRadius: 10, padding: '12px 14px' }}>
                    <p style={{ fontSize: '0.8rem', color: '#FF3B4E', marginBottom: 8 }}>
                      Remove <b>{confirmDelete.name}</b>? This cannot be undone.
                    </p>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => removeMember(confirmDelete)}
                        style={{ flex: 1, background: 'rgba(255,59,78,0.2)', border: '1px solid rgba(255,59,78,0.5)', borderRadius: 7, padding: '6px', cursor: 'pointer', color: '#FF3B4E', fontSize: '0.78rem', fontFamily: 'var(--font-head)' }}>
                        Yes, Remove
                      </button>
                      <button onClick={() => setConfirmDelete(null)}
                        style={{ flex: 1, background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: 7, padding: '6px', cursor: 'pointer', color: 'var(--gray)', fontSize: '0.78rem' }}>
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Member Detail */}
          <AnimatePresence mode="wait">
            {member ? (
              <motion.div key={member.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                {/* Member Header */}
                <div className="glass" style={{ padding: 24, marginBottom: 16 }}>
                  <div className="family-member-header" style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
                    <div style={{ fontSize: '3rem' }}>{member.emoji}</div>
                    <div style={{ flex: 1 }}>
                      <h2 className="font-head" style={{ fontSize: '1.4rem', marginBottom: 4 }}>{member.name}</h2>
                      <p className="text-muted" style={{ fontSize: '0.85rem' }}>{member.relation} • Age {member.age} • {member.reports} reports</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {(member.conditions || []).map((c, i) => (
                          <span key={i} className="badge badge-high">{c}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <HealthRing score={member.score} size={100} strokeWidth={9} />
                      <p className="text-muted" style={{ fontSize: '0.7rem', marginTop: 4 }}>Health Score</p>
                    </div>
                  </div>

                  {/* Alerts */}
                  {(member.alerts || []).length > 0 && (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {member.alerts.map((alert, i) => (
                        <div key={i} style={{
                          display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', borderRadius: 9,
                          background: alert.type === 'critical' ? 'rgba(255,59,78,0.1)' : 'rgba(255,183,77,0.1)',
                          border: `1px solid ${alert.type === 'critical' ? 'rgba(255,59,78,0.3)' : 'rgba(255,183,77,0.3)'}`,
                        }}>
                          <AlertTriangle size={13} style={{ color: alert.type === 'critical' ? '#FF3B4E' : '#FFB74D', flexShrink: 0 }} />
                          <span style={{ fontSize: '0.8rem', color: alert.type === 'critical' ? '#FF3B4E' : '#FFB74D' }}>{alert.text}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Actions for member */}
                <div className="family-quick-actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  {[
                    { icon: FileText, label: 'Upload Report', path: '/report', color: '#00D4AA' },
                    { icon: TrendingUp, label: 'Health Trends', path: '/trends', color: '#00E676' },
                    { icon: Heart, label: 'Fingerprint', path: '/fingerprint', color: '#FF6B9D' },
                  ].map(({ icon: Icon, label, path, color }) => (
                    <Link key={label} to={path} style={{ textDecoration: 'none' }}>
                      <div className="glass glass-hover" style={{ padding: '14px', textAlign: 'center', cursor: 'pointer' }}>
                        <Icon size={20} style={{ color, marginBottom: 6 }} />
                        <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-head)' }}>{label}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 40, background: 'rgba(255,255,255,0.02)', borderRadius: 20, border: '1px dashed var(--glass-border)' }}>
                <Users size={48} style={{ color: 'var(--gray)', opacity: 0.3, marginBottom: 16 }} />
                <h3 className="font-head" style={{ fontSize: '1.1rem', marginBottom: 8 }}>No Family Members Found</h3>
                <p className="text-muted" style={{ fontSize: '0.85rem', textAlign: 'center', marginBottom: 20 }}>Add your family members to track their health and get unified AI insights.</p>
                <button className="btn-primary" onClick={() => setShowAddForm(true)} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Plus size={16} /> Add First Member
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Family-Wide Insights */}
        {members.length > 0 && (
          <div className="family-insights-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div className="glass" style={{ padding: 24 }}>
              <h2 className="font-head" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem', marginBottom: 16 }}>
                🧬 Family-Wide Insights
                {loadingInsights && <Loader size={14} className="spin-fast" style={{ color: 'var(--teal)' }} />}
              </h2>
              
              {!insights && !loadingInsights ? (
                <p className="text-muted" style={{ fontSize: '0.85rem' }}>AI is ready to analyze your family's health once you add members.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {(insights?.family_insights || []).map((item, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                      style={{
                        padding: '12px 16px', borderRadius: 10,
                        background: 'rgba(0,212,170,0.08)',
                        border: '1px solid rgba(0,212,170,0.2)',
                      }}>
                      <p style={{ fontSize: '0.82rem', marginBottom: 5, color: 'var(--teal)', lineHeight: 1.5 }}>
                        {item.insight}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--gray)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <ChevronRight size={11} /> {item.action}
                      </p>
                    </motion.div>
                  ))}
                  {insights?.family_summary && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--gray)', fontStyle: 'italic', marginTop: 10, padding: 10, borderTop: '1px solid var(--glass-border)' }}>
                      "{insights.family_summary}"
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="glass" style={{ padding: 24 }}>
              <h2 className="font-head" style={{ fontSize: '1rem', marginBottom: 16 }}>🥗 Shared Family Diet Plan</h2>
              {!insights && !loadingInsights ? (
                <p className="text-muted" style={{ fontSize: '0.85rem' }}>Add family members to see personalized diet recommendations for everyone.</p>
              ) : (
                <>
                  <p className="text-muted" style={{ fontSize: '0.82rem', marginBottom: 14 }}>
                    Based on your family's profiles, here are recommendations for the whole household:
                  </p>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {(insights?.shared_diet_recommendations || []).map((tip, i) => (
                      <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--teal)', flexShrink: 0, marginTop: 6 }} />
                        <span style={{ fontSize: '0.83rem', color: 'var(--gray-light)', lineHeight: 1.5 }}>{tip}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--glass-border)', display: 'flex', gap: 8 }}>
                <Link to="/nutrition" style={{ textDecoration: 'none', flex: 1 }}>
                  <button className="btn-ghost btn-sm" style={{ width: '100%' }}>Detailed Nutrition Plan →</button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </AppLayout>
  )
}
