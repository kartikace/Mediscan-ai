import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, CheckCircle, AlertCircle, Lock, X, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { grantConsent, getConsentStatus } from '../../lib/consent-api'

// DPDP Act 2023 — Consent types with user-friendly descriptions
const CONSENT_ITEMS = [
  {
    id: 'symptom_processing',
    title: 'Process my symptoms for health analysis',
    titleHi: 'स्वास्थ्य विश्लेषण के लिए मेरे लक्षणों को प्रोसेस करें',
    description: 'We analyze the symptoms you describe to provide AI-powered health insights.',
    descHi: 'AI स्वास्थ्य जानकारी देने के लिए हम आपके लक्षणों का विश्लेषण करते हैं।',
    required: true,
    requiredReason: 'Required for core symptom checking features'
  },
  {
    id: 'report_storage',
    title: 'Store my medical reports securely',
    titleHi: 'मेरी मेडिकल रिपोर्ट सुरक्षित रूप से स्टोर करें',
    description: 'Your uploaded reports are encrypted and stored to enable report analysis.',
    descHi: 'आपकी अपलोड की गई रिपोर्टें एन्क्रिप्टेड होकर स्टोर की जाती हैं।',
    required: true,
    requiredReason: 'Required for report analysis features'
  },
  {
    id: 'ai_training',
    title: 'Use anonymized data to improve AI',
    titleHi: 'AI को बेहतर बनाने के लिए अनामित डेटा का उपयोग करें',
    description: 'Anonymized, non-identifiable data helps us improve health predictions for all users.',
    descHi: 'अनामित डेटा सभी उपयोगकर्ताओं के लिए स्वास्थ्य पूर्वानुमान बेहतर बनाने में मदद करता है।',
    required: false
  },
  {
    id: 'marketing',
    title: 'Send health tips and updates',
    titleHi: 'स्वास्थ्य टिप्स और अपडेट भेजें',
    description: 'Receive personalized health tips, feature updates, and wellness reminders.',
    descHi: 'व्यक्तिगत स्वास्थ्य टिप्स, फीचर अपडेट और वेलनेस रिमाइंडर प्राप्त करें।',
    required: false
  },
  {
    id: 'telemedicine_share',
    title: 'Share data with telemedicine partners',
    titleHi: 'टेलीमेडिसिन पार्टनर्स के साथ डेटा शेयर करें',
    description: 'Share relevant health data with verified telemedicine doctors when you consult them.',
    descHi: 'जब आप परामर्श करें तो सत्यापित टेलीमेडिसिन डॉक्टरों के साथ स्वास्थ्य डेटा शेयर करें।',
    required: false
  }
]

export default function ConsentModal({ onComplete }) {
  const [consents, setConsents] = useState(() => {
    const init = {}
    CONSENT_ITEMS.forEach(item => { init[item.id] = item.required })
    return init
  })
  const [loading, setLoading] = useState(false)
  const [showHindi, setShowHindi] = useState(false)
  const [tooltipId, setTooltipId] = useState(null)

  const requiredGranted = CONSENT_ITEMS
    .filter(i => i.required)
    .every(i => consents[i.id])

  const handleToggle = (id, required) => {
    if (required) {
      setTooltipId(id)
      setTimeout(() => setTooltipId(null), 2500)
      return
    }
    setConsents(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const handleContinue = async () => {
    setLoading(true)
    try {
      // Grant all enabled consents
      for (const [type, granted] of Object.entries(consents)) {
        if (granted) {
          await grantConsent(type, 'v1.0')
        }
      }
      toast.success('Preferences saved!')
      onComplete?.()
    } catch (err) {
      toast.error('Failed to save consents. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16, overflowY: 'auto'
      }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 22 }}
        className="glass"
        style={{ maxWidth: 560, width: '100%', padding: '32px 28px', borderRadius: 20, maxHeight: '90vh', overflowY: 'auto' }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(0,212,170,0.2), rgba(0,102,204,0.2))',
            border: '2px solid rgba(0,212,170,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px'
          }}>
            <Shield size={26} style={{ color: 'var(--teal)' }} />
          </div>
          <h2 className="font-head" style={{ fontSize: '1.5rem', marginBottom: 6 }}>
            Your data, your control
          </h2>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            MediScan AI follows India's <strong>DPDP Act 2023</strong>
          </p>
          <button
            onClick={() => setShowHindi(p => !p)}
            style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--teal)', background: 'none', border: '1px solid rgba(0,212,170,0.3)', borderRadius: 20, padding: '3px 12px', cursor: 'pointer' }}
          >
            {showHindi ? 'Show English' : 'हिंदी में देखें'}
          </button>
        </div>

        {/* Privacy notice version */}
        <div style={{ marginBottom: 20, padding: '8px 14px', background: 'rgba(0,212,170,0.05)', borderRadius: 8, fontSize: '0.75rem', color: 'var(--gray)', display: 'flex', justifyContent: 'space-between' }}>
          <span>Privacy Notice</span>
          <span style={{ color: 'var(--teal)', fontWeight: 600 }}>v1.0 · 2024</span>
        </div>

        {/* Consent items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
          {CONSENT_ITEMS.map(item => (
            <div key={item.id} style={{ position: 'relative' }}>
              <div
                style={{
                  padding: '14px 16px',
                  background: consents[item.id] ? 'rgba(0,212,170,0.06)' : 'rgba(255,255,255,0.03)',
                  borderRadius: 12,
                  border: `1px solid ${consents[item.id] ? 'rgba(0,212,170,0.25)' : 'rgba(255,255,255,0.08)'}`,
                  display: 'flex', alignItems: 'flex-start', gap: 14,
                  cursor: item.required ? 'default' : 'pointer',
                  transition: 'all 0.2s'
                }}
                onClick={() => handleToggle(item.id, item.required)}
              >
                {/* Toggle */}
                <div style={{ flexShrink: 0, marginTop: 2 }}>
                  <div style={{
                    width: 44, height: 24, borderRadius: 12,
                    background: consents[item.id] ? 'var(--teal)' : 'rgba(255,255,255,0.15)',
                    position: 'relative', transition: 'background 0.2s',
                    opacity: item.required ? 0.7 : 1
                  }}>
                    <div style={{
                      position: 'absolute', top: 3, left: consents[item.id] ? 23 : 3,
                      width: 18, height: 18, borderRadius: '50%', background: '#fff',
                      transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
                    }} />
                  </div>
                </div>

                {/* Content */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                    <span className="font-head" style={{ fontSize: '0.88rem' }}>
                      {showHindi ? item.titleHi : item.title}
                    </span>
                    <span style={{
                      fontSize: '0.65rem', padding: '2px 8px', borderRadius: 10, fontWeight: 700,
                      background: item.required ? 'rgba(255,100,100,0.15)' : 'rgba(0,212,170,0.12)',
                      color: item.required ? '#ff6464' : 'var(--teal)'
                    }}>
                      {item.required ? 'REQUIRED' : 'OPTIONAL'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--gray)', lineHeight: 1.4 }}>
                    {showHindi ? item.descHi : item.description}
                  </p>
                </div>
              </div>

              {/* Required tooltip */}
              <AnimatePresence>
                {tooltipId === item.id && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    style={{
                      position: 'absolute', bottom: -36, left: 0, right: 0,
                      background: 'rgba(255,100,100,0.15)', border: '1px solid rgba(255,100,100,0.3)',
                      borderRadius: 8, padding: '6px 12px', fontSize: '0.75rem', color: '#ff8080', zIndex: 10
                    }}
                  >
                    <Lock size={10} style={{ display: 'inline', marginRight: 4 }} />
                    {item.requiredReason}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {/* Continue button */}
        <button
          className="btn-primary"
          onClick={handleContinue}
          disabled={loading || !requiredGranted}
          style={{ width: '100%', padding: '14px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {loading ? (
            <span className="spin-fast" style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />
          ) : (
            <><CheckCircle size={16} /> Continue to MediScan AI</>
          )}
        </button>

        <p style={{ textAlign: 'center', marginTop: 12, fontSize: '0.72rem', color: 'var(--gray)' }}>
          You can change these preferences anytime in <strong>Settings → Privacy</strong>
        </p>
      </motion.div>
    </motion.div>
  )
}
