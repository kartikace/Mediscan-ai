import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, Download, Trash2, MessageSquare, CheckCircle, AlertTriangle, ToggleLeft, ToggleRight, Loader, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getConsentStatus, withdrawConsent, grantConsent,
  exportData, requestDeletion, submitGrievance
} from '../../lib/consent-api'

const CONSENT_META = {
  symptom_processing: { label: 'Process Symptoms', desc: 'Analyze symptoms for health insights', required: true },
  report_storage: { label: 'Store Reports', desc: 'Encrypt & store uploaded medical reports', required: true },
  ai_training: { label: 'Improve AI', desc: 'Use anonymized data to improve predictions', required: false },
  marketing: { label: 'Health Tips & Updates', desc: 'Receive health tips and feature updates', required: false },
  third_party_share: { label: 'Third Party Sharing', desc: 'Share data with verified health partners', required: false },
  telemedicine_share: { label: 'Telemedicine Sharing', desc: 'Share with telemedicine doctors on consultation', required: false }
}

// ── Withdrawal confirmation modal
function WithdrawModal({ consent, onConfirm, onCancel }) {
  const IMPACT = {
    ai_training: 'Your data will no longer help improve AI predictions for all users.',
    marketing: 'You will stop receiving health tips and feature notifications.',
    third_party_share: 'Your data will not be shared with any third-party health partners.',
    telemedicine_share: 'Doctors on our telemedicine platform won\'t have access to your health data.'
  }
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="glass" style={{ maxWidth: 420, width: '100%', padding: 28, borderRadius: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <AlertTriangle size={20} style={{ color: '#FFB74D', flexShrink: 0 }} />
          <h3 className="font-head" style={{ fontSize: '1rem', color: '#FFB74D' }}>Withdraw Consent?</h3>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.6, marginBottom: 8 }}>
          {IMPACT[consent] || `Withdrawing this consent will stop the associated feature.`}
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 20 }}>
          This won't affect other features. You can re-enable this anytime.
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: '10px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: 'var(--gray)', cursor: 'pointer', fontSize: '0.88rem' }}>
            Cancel
          </button>
          <button onClick={onConfirm} style={{ flex: 1, padding: '10px', background: 'rgba(255,100,100,0.15)', border: '1px solid rgba(255,100,100,0.3)', borderRadius: 8, color: '#ff8080', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600 }}>
            Withdraw
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── Delete account confirmation modal
function DeleteModal({ onConfirm, onCancel }) {
  const [typed, setTyped] = useState('')
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="glass" style={{ maxWidth: 420, width: '100%', padding: 28, borderRadius: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 className="font-head" style={{ fontSize: '1rem', color: '#ff6464' }}>⚠️ Request Account Deletion</h3>
          <button onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray)' }}><X size={16} /></button>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.6, marginBottom: 16 }}>
          Your data will be permanently deleted within <strong>30 days</strong> as required by DPDP Act 2023. This includes all health records, reports, and account information.
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--gray)', marginBottom: 8 }}>Type <strong>DELETE</strong> to confirm:</p>
        <input
          className="input-glass" value={typed}
          onChange={e => setTyped(e.target.value)}
          placeholder="DELETE"
          style={{ marginBottom: 16, textTransform: 'uppercase' }}
        />
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: '10px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: 'var(--gray)', cursor: 'pointer' }}>Cancel</button>
          <button
            onClick={onConfirm}
            disabled={typed !== 'DELETE'}
            style={{ flex: 1, padding: '10px', background: typed === 'DELETE' ? 'rgba(255,50,50,0.2)' : 'rgba(255,255,255,0.05)', border: `1px solid ${typed === 'DELETE' ? 'rgba(255,50,50,0.4)' : 'rgba(255,255,255,0.08)'}`, borderRadius: 8, color: typed === 'DELETE' ? '#ff6464' : 'var(--gray)', cursor: typed === 'DELETE' ? 'pointer' : 'not-allowed', fontWeight: 600 }}
          >
            Submit Request
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function PrivacyDashboard() {
  const [consentStatus, setConsentStatus] = useState({})
  const [consentDetails, setConsentDetails] = useState({})
  const [loading, setLoading] = useState(true)
  const [withdrawTarget, setWithdrawTarget] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showGrievance, setShowGrievance] = useState(false)
  const [grievanceSubject, setGrievanceSubject] = useState('')
  const [grievanceDesc, setGrievanceDesc] = useState('')
  const [actionLoading, setActionLoading] = useState('')

  const loadConsents = async () => {
    try {
      const data = await getConsentStatus()
      setConsentStatus(data.status || {})
      setConsentDetails(data.details || {})
    } catch { toast.error('Failed to load privacy settings') }
    finally { setLoading(false) }
  }

  useEffect(() => { loadConsents() }, [])

  const handleToggle = async (type, meta) => {
    if (meta.required) { toast('This consent is required for core features', { icon: '🔒' }); return }
    if (consentStatus[type]) {
      setWithdrawTarget(type)
    } else {
      setActionLoading(type)
      try {
        await grantConsent(type, 'v1.0')
        toast.success(`${meta.label} enabled`)
        await loadConsents()
      } catch { toast.error('Failed to update consent') }
      finally { setActionLoading('') }
    }
  }

  const handleWithdrawConfirm = async () => {
    setActionLoading(withdrawTarget)
    setWithdrawTarget(null)
    try {
      await withdrawConsent(withdrawTarget)
      toast.success('Consent withdrawn successfully')
      await loadConsents()
    } catch (err) { toast.error(err.message || 'Failed to withdraw consent') }
    finally { setActionLoading('') }
  }

  const handleExport = async () => {
    setActionLoading('export')
    try {
      const data = await exportData()
      const blob = new Blob([JSON.stringify(data.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `mediscan-data-export-${Date.now()}.json`; a.click()
      URL.revokeObjectURL(url)
      toast.success('Data exported successfully!')
    } catch { toast.error('Export failed. Try again.') }
    finally { setActionLoading('') }
  }

  const handleDeleteRequest = async () => {
    setShowDeleteModal(false)
    setActionLoading('delete')
    try {
      const res = await requestDeletion(['all'])
      toast.success(`Deletion request submitted. Ticket: ${res.request_id}`)
    } catch { toast.error('Failed to submit deletion request') }
    finally { setActionLoading('') }
  }

  const handleGrievance = async () => {
    if (!grievanceSubject.trim() || grievanceDesc.trim().length < 20) {
      toast.error('Please fill all fields (description min 20 chars)'); return
    }
    setActionLoading('grievance')
    try {
      const res = await submitGrievance(grievanceSubject, grievanceDesc)
      toast.success(`Grievance submitted! Ticket ID: ${res.ticket_id}`)
      setGrievanceSubject(''); setGrievanceDesc(''); setShowGrievance(false)
    } catch { toast.error('Failed to submit grievance') }
    finally { setActionLoading('') }
  }

  if (loading) return (
    <div style={{ padding: 40, textAlign: 'center' }}>
      <Loader size={24} className="spin-fast" style={{ color: 'var(--teal)' }} />
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <AnimatePresence>
        {withdrawTarget && <WithdrawModal consent={withdrawTarget} onConfirm={handleWithdrawConfirm} onCancel={() => setWithdrawTarget(null)} />}
        {showDeleteModal && <DeleteModal onConfirm={handleDeleteRequest} onCancel={() => setShowDeleteModal(false)} />}
      </AnimatePresence>

      {/* Header */}
      <div className="glass" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 12, borderLeft: '3px solid var(--teal)' }}>
        <Shield size={20} style={{ color: 'var(--teal)' }} />
        <div>
          <h3 className="font-head" style={{ fontSize: '0.95rem', marginBottom: 2 }}>Privacy Dashboard</h3>
          <p className="text-muted" style={{ fontSize: '0.78rem' }}>DPDP Act 2023 compliant · Manage your data preferences</p>
        </div>
      </div>

      {/* Consent Toggles */}
      <div className="glass" style={{ padding: 20 }}>
        <h4 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 16, color: 'var(--teal)' }}>🔒 Data Consent Settings</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {Object.entries(CONSENT_META).map(([type, meta]) => {
            const active = consentStatus[type]
            const detail = consentDetails[type]
            const isLoading = actionLoading === type
            return (
              <div key={type} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 14px', borderRadius: 10,
                background: active ? 'rgba(0,212,170,0.05)' : 'rgba(255,255,255,0.02)',
                border: `1px solid ${active ? 'rgba(0,212,170,0.2)' : 'rgba(255,255,255,0.06)'}`
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <span className="font-head" style={{ fontSize: '0.85rem' }}>{meta.label}</span>
                    {meta.required && <span style={{ fontSize: '0.6rem', padding: '1px 6px', borderRadius: 8, background: 'rgba(255,100,100,0.1)', color: '#ff8080' }}>REQUIRED</span>}
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>{meta.desc}</p>
                  {detail && (
                    <p style={{ fontSize: '0.68rem', color: 'var(--gray)', marginTop: 2 }}>
                      Consented {detail.granted_at ? new Date(detail.granted_at).toLocaleDateString('en-IN') : ''} · {detail.version}
                    </p>
                  )}
                </div>
                <button onClick={() => handleToggle(type, meta)} disabled={isLoading || meta.required} style={{ background: 'none', border: 'none', cursor: meta.required ? 'default' : 'pointer', opacity: isLoading ? 0.5 : 1, flexShrink: 0 }}>
                  {isLoading ? <Loader size={20} className="spin-fast" style={{ color: 'var(--teal)' }} /> :
                    active ? <ToggleRight size={28} style={{ color: 'var(--teal)' }} /> : <ToggleLeft size={28} style={{ color: 'var(--gray)' }} />}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Data Actions */}
      <div className="glass" style={{ padding: 20 }}>
        <h4 className="font-head" style={{ fontSize: '0.88rem', marginBottom: 16, color: 'var(--teal)' }}>📦 Your Data Rights (DPDP Act 2023)</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button onClick={handleExport} disabled={actionLoading === 'export'}
            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.2)', borderRadius: 10, cursor: 'pointer', textAlign: 'left' }}>
            {actionLoading === 'export' ? <Loader size={16} className="spin-fast" style={{ color: 'var(--teal)' }} /> : <Download size={16} style={{ color: 'var(--teal)' }} />}
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--teal)' }}>Download My Data</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--gray)' }}>Export all your data as JSON (Right to Access)</div>
            </div>
          </button>

          <button onClick={() => setShowDeleteModal(true)} disabled={actionLoading === 'delete'}
            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'rgba(255,100,100,0.05)', border: '1px solid rgba(255,100,100,0.15)', borderRadius: 10, cursor: 'pointer', textAlign: 'left' }}>
            {actionLoading === 'delete' ? <Loader size={16} className="spin-fast" style={{ color: '#ff8080' }} /> : <Trash2 size={16} style={{ color: '#ff8080' }} />}
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#ff8080' }}>Request Account Deletion</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--gray)' }}>Permanently delete all data within 30 days (Right to Erasure)</div>
            </div>
          </button>
        </div>
      </div>

      {/* Grievance */}
      <div className="glass" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h4 className="font-head" style={{ fontSize: '0.88rem', color: 'var(--teal)' }}>📣 Submit a Grievance</h4>
          <button onClick={() => setShowGrievance(p => !p)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray)', fontSize: '0.8rem' }}>
            {showGrievance ? 'Close' : 'Open form'}
          </button>
        </div>

        <div style={{ marginBottom: 12, padding: '10px 14px', background: 'rgba(0,212,170,0.05)', borderRadius: 8, fontSize: '0.75rem', color: 'var(--gray)' }}>
          <strong style={{ color: 'var(--teal)' }}>Grievance Officer:</strong> MediScan AI Team<br />
          <strong style={{ color: 'var(--teal)' }}>Email:</strong> Mediscanai1107@gmail.com<br />
          <strong style={{ color: 'var(--teal)' }}>Response time:</strong> Within 30 days (DPDP Act 2023)
        </div>

        <AnimatePresence>
          {showGrievance && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input className="input-glass" value={grievanceSubject} onChange={e => setGrievanceSubject(e.target.value)} placeholder="Subject of your grievance" />
                <textarea className="input-glass" value={grievanceDesc} onChange={e => setGrievanceDesc(e.target.value)} placeholder="Describe your grievance in detail (min 20 characters)..." style={{ height: 100, resize: 'vertical' }} />
                <button onClick={handleGrievance} disabled={actionLoading === 'grievance'} className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {actionLoading === 'grievance' ? <Loader size={14} className="spin-fast" /> : <><MessageSquare size={14} /> Submit Grievance</>}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
