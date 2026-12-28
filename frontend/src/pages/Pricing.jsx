import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'
import {
  Zap, Shield, Star, Check, Crown, Sparkles,
  HeartPulse, Brain, Pill, Dna, Users, Bell,
  MessageSquare, X
} from 'lucide-react'

const API_BASE = ''

// Token helper for authenticated API calls
function getToken() {
  return localStorage.getItem('mediscan_token') || sessionStorage.getItem('mediscan_token') || null
}

// ── Load Razorpay SDK once ──────────────────────────────────────
function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload  = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

// ── Plan data ──────────────────────────────────────────────────
const plans = [
  {
    key: 'free',
    name: 'Free',
    price: 0,
    priceLabel: '₹0',
    period: 'forever',
    icon: <HeartPulse size={26} />,
    color: '#5A6A7A',
    gradient: 'linear-gradient(135deg, #5A6A7A, #8FA0B0)',
    glowColor: 'rgba(90,106,122,0.25)',
    badge: null,
    features: [
      { text: '5 AI analyses / month', ok: true },
      { text: 'Basic symptom checker', ok: true },
      { text: 'Medicine info lookup', ok: true },
      { text: 'Email support', ok: true },
      { text: 'Report analyser', ok: false },
      { text: 'Drug interactions', ok: false },
      { text: 'Family Vault', ok: false },
      { text: 'Nutrition advisor', ok: false },
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    price: 49900,
    priceLabel: '₹499',
    period: '/ month',
    icon: <Zap size={26} />,
    color: '#0066CC',
    gradient: 'linear-gradient(135deg, #0066CC, #00AAFF)',
    glowColor: 'rgba(0,102,204,0.30)',
    badge: 'Most Popular',
    features: [
      { text: 'Unlimited AI analyses', ok: true },
      { text: 'Full report analyser', ok: true },
      { text: 'Drug interaction checker', ok: true },
      { text: 'Mental health tools', ok: true },
      { text: 'Nutrition advisor', ok: true },
      { text: 'Family Vault (5 members)', ok: true },
      { text: 'Priority support', ok: true },
      { text: 'Health Fingerprint AI', ok: false },
    ],
  },
  {
    key: 'elite',
    name: 'Elite',
    price: 99900,
    priceLabel: '₹999',
    period: '/ month',
    icon: <Crown size={26} />,
    color: '#C97D10',
    gradient: 'linear-gradient(135deg, #C97D10, #FFB84D)',
    glowColor: 'rgba(201,125,16,0.30)',
    badge: 'All Features',
    features: [
      { text: 'Everything in Pro', ok: true },
      { text: 'Health Fingerprint AI', ok: true },
      { text: 'Daily AI health briefing', ok: true },
      { text: 'Vaccination tracker', ok: true },
      { text: 'Second opinion AI', ok: true },
      { text: 'Doctor Finder', ok: true },
      { text: 'Emergency SOS', ok: true },
      { text: 'Dedicated concierge support', ok: true },
    ],
  },
]

// ── Feature highlight icons ─────────────────────────────────────
const featureHighlights = [
  { icon: <Brain size={22} />, label: 'AI Symptom Analysis', color: '#0066CC' },
  { icon: <Pill size={22} />,  label: 'Medicine Database', color: '#00D4AA' },
  { icon: <Dna size={22} />,   label: 'Health Fingerprint', color: '#9B59B6' },
  { icon: <Users size={22} />, label: 'Family Vault', color: '#E67E22' },
  { icon: <Bell size={22} />,  label: 'Smart Reminders', color: '#E74C3C' },
  { icon: <MessageSquare size={22} />, label: 'Second Opinion AI', color: '#27AE60' },
]

export default function Pricing() {
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(null)   // which plan is paying
  const [activePlan, setActivePlan] = useState('free')
  const [showSuccess, setShowSuccess] = useState(false)
  const [paidPlan, setPaidPlan] = useState(null)
  const [annual, setAnnual] = useState(false)

  const handlePay = async (plan) => {
    if (plan.key === 'free') return

    const sdkLoaded = await loadRazorpay()
    if (!sdkLoaded) {
      toast.error('Unable to load payment gateway. Please check your connection.')
      return
    }

    setLoading(plan.key)
    const toastId = toast.loading('Creating your order…')

    try {
      const token = getToken()
      const res = await fetch(`${API_BASE}/api/payments/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ plan: plan.key }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Order creation failed')
      }

      const order = await res.json()
      toast.dismiss(toastId)

      const options = {
        key: order.key_id,  // Use key_id from server response — never hardcode
        amount: order.amount,
        currency: order.currency,
        name: 'MediScan AI',
        description: `${plan.name} Plan – Monthly Subscription`,
        image: '/favicon.svg',
        order_id: order.order_id,
        prefill: {
          name:  user?.name  || '',
          email: user?.email || '',
        },
        theme: { color: plan.color },
        modal: {
          ondismiss: () => {
            setLoading(null)
            toast('Payment cancelled', { icon: '❌' })
          },
        },
        handler: async (response) => {
          const verifyId = toast.loading('Verifying payment…')
          try {
            const vRes = await fetch(`${API_BASE}/api/payments/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature:  response.razorpay_signature,
                plan: plan.key,
              }),
            })
            const vData = await vRes.json()
            if (!vRes.ok) throw new Error(vData.detail || 'Verification failed')

            toast.success(`🎉 ${plan.name} plan activated!`, { id: verifyId, duration: 4000 })
            setActivePlan(plan.key)
            setPaidPlan(plan)
            setShowSuccess(true)
          } catch (e) {
            toast.error(e.message, { id: verifyId })
          } finally {
            setLoading(null)
          }
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (resp) => {
        toast.error(`Payment failed: ${resp.error.description}`)
        setLoading(null)
      })
      rzp.open()

    } catch (err) {
      toast.error(err.message, { id: toastId })
      setLoading(null)
    }
  }

  return (
    <AppLayout>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{ maxWidth: 1100, margin: '0 auto' }}
      >
        {/* ── Header ── */}
        <div style={{ textAlign: 'center', marginBottom: 52 }}>
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 16px', borderRadius: 50,
              background: 'linear-gradient(135deg, rgba(0,102,204,0.12), rgba(0,212,170,0.12))',
              border: '1px solid rgba(0,102,204,0.2)',
              color: '#0066CC', fontSize: '0.78rem', fontWeight: 600,
              letterSpacing: '0.5px', marginBottom: 20,
            }}
          >
            <Sparkles size={13} /> UPGRADE YOUR HEALTH
          </motion.div>

          <h1 className="font-head" style={{ fontSize: '2.6rem', marginBottom: 14, lineHeight: 1.15 }}>
            Choose Your{' '}
            <span style={{ background: 'linear-gradient(90deg, #0066CC, #00D4AA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Health Journey
            </span>
          </h1>
          <p className="text-muted" style={{ fontSize: '1.05rem', maxWidth: 520, margin: '0 auto 30px' }}>
            Unlock the full power of AI-driven healthcare with a plan built for you.
          </p>

          {/* Annual toggle */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12,
            background: 'rgba(0,102,204,0.06)', border: '1px solid rgba(0,102,204,0.15)',
            borderRadius: 50, padding: '6px 12px'
          }}>
            <span style={{ fontSize: '0.82rem', color: annual ? '#8FA0B0' : '#0066CC', fontWeight: 600 }}>Monthly</span>
            <button
              id="billing-toggle"
              onClick={() => setAnnual(!annual)}
              style={{
                width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                background: annual ? 'linear-gradient(135deg, #0066CC, #00D4AA)' : 'rgba(0,102,204,0.2)',
                position: 'relative', transition: 'all 0.3s',
              }}
            >
              <span style={{
                position: 'absolute', top: 3,
                left: annual ? 23 : 3,
                width: 18, height: 18, borderRadius: '50%',
                background: '#fff', transition: 'left 0.3s',
                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
              }} />
            </button>
            <span style={{ fontSize: '0.82rem', color: annual ? '#0066CC' : '#8FA0B0', fontWeight: 600 }}>
              Annual <span style={{ color: '#00D4AA' }}>–20%</span>
            </span>
          </div>
        </div>

        {/* ── Pricing Cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, marginBottom: 72 }}>
          {plans.map((plan, i) => {
            const isActive = activePlan === plan.key
            const isPaying = loading === plan.key
            const displayPrice = annual && plan.price > 0
              ? `₹${Math.floor(plan.price * 12 * 0.8 / 100).toLocaleString('en-IN')}`
              : plan.priceLabel

            return (
              <motion.div
                key={plan.key}
                id={`plan-card-${plan.key}`}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i, duration: 0.5 }}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                style={{
                  position: 'relative',
                  borderRadius: 20,
                  padding: plan.badge ? '32px 28px 28px' : '28px',
                  background: plan.key === 'pro'
                    ? 'linear-gradient(160deg, #001A33 0%, #002244 100%)'
                    : 'rgba(255,255,255,0.9)',
                  border: plan.key === 'pro'
                    ? '1px solid rgba(0,102,204,0.5)'
                    : '1px solid rgba(0,0,0,0.07)',
                  boxShadow: plan.key === 'pro'
                    ? `0 8px 40px ${plan.glowColor}, 0 0 0 1px rgba(0,102,204,0.3)`
                    : '0 4px 20px rgba(0,0,0,0.06)',
                  cursor: 'default',
                  overflow: 'visible',
                }}
              >
                {/* Badge */}
                {plan.badge && (
                  <div style={{
                    position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)',
                    background: plan.gradient, color: '#fff',
                    padding: '5px 18px', borderRadius: 50,
                    fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.5px',
                    whiteSpace: 'nowrap',
                    boxShadow: `0 4px 14px ${plan.glowColor}`,
                  }}>
                    {plan.badge}
                  </div>
                )}

                {/* Icon */}
                <div style={{
                  width: 52, height: 52, borderRadius: 14,
                  background: plan.gradient,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', marginBottom: 20,
                  boxShadow: `0 6px 18px ${plan.glowColor}`,
                }}>
                  {plan.icon}
                </div>

                <h2 className="font-head" style={{
                  fontSize: '1.3rem', marginBottom: 4,
                  color: plan.key === 'pro' ? '#fff' : '#1A2B3C'
                }}>
                  {plan.name}
                </h2>

                {/* Price */}
                <div style={{ marginBottom: 24 }}>
                  <span style={{
                    fontSize: '2.4rem', fontWeight: 800,
                    color: plan.key === 'pro' ? '#fff' : '#1A2B3C',
                    background: plan.key !== 'free' ? plan.gradient : 'none',
                    WebkitBackgroundClip: plan.key !== 'free' ? 'text' : 'none',
                    WebkitTextFillColor: plan.key !== 'free' ? 'transparent' : (plan.key === 'pro' ? '#fff' : '#1A2B3C'),
                  }}>
                    {displayPrice}
                  </span>
                  {plan.price > 0 && (
                    <span style={{
                      fontSize: '0.85rem',
                      color: plan.key === 'pro' ? 'rgba(255,255,255,0.6)' : '#8FA0B0',
                      marginLeft: 4
                    }}>
                      {annual ? '/ year' : plan.period}
                    </span>
                  )}
                </div>

                {/* Features */}
                <ul style={{ listStyle: 'none', marginBottom: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {plan.features.map((feat, fi) => (
                    <li key={fi} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      fontSize: '0.85rem',
                      color: !feat.ok
                        ? (plan.key === 'pro' ? 'rgba(255,255,255,0.25)' : '#C0CDD8')
                        : (plan.key === 'pro' ? 'rgba(255,255,255,0.9)' : '#3A4A5C'),
                    }}>
                      {feat.ok
                        ? <Check size={15} style={{ color: plan.color, flexShrink: 0 }} />
                        : <X size={15} style={{ opacity: 0.4, flexShrink: 0 }} />
                      }
                      {feat.text}
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <button
                  id={`btn-plan-${plan.key}`}
                  disabled={isPaying || (plan.key === 'free') || isActive}
                  onClick={() => handlePay(plan)}
                  style={{
                    width: '100%', padding: '14px', borderRadius: 12, border: 'none',
                    cursor: plan.key === 'free' || isActive ? 'default' : 'pointer',
                    fontWeight: 700, fontSize: '0.92rem',
                    background: plan.key === 'free'
                      ? 'rgba(90,106,122,0.1)'
                      : isActive
                        ? 'rgba(0,212,170,0.15)'
                        : plan.gradient,
                    color: plan.key === 'free'
                      ? '#8FA0B0'
                      : isActive
                        ? '#00D4AA'
                        : '#fff',
                    boxShadow: (plan.key !== 'free' && !isActive) ? `0 6px 20px ${plan.glowColor}` : 'none',
                    transition: 'all 0.25s',
                    transform: isPaying ? 'scale(0.97)' : 'none',
                  }}
                >
                  {isPaying
                    ? '⏳ Processing…'
                    : isActive && plan.key !== 'free'
                      ? '✅ Active Plan'
                      : plan.key === 'free'
                        ? 'Current Plan'
                        : `Upgrade to ${plan.name}`
                  }
                </button>
              </motion.div>
            )
          })}
        </div>

        {/* ── Feature Highlights Row ── */}
        <div style={{
          textAlign: 'center',
          marginBottom: 40,
          padding: '32px',
          background: 'rgba(0,102,204,0.03)',
          border: '1px solid rgba(0,102,204,0.1)',
          borderRadius: 20,
        }}>
          <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 24 }}>
            🔬 What's inside MediScan AI
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: 16,
          }}>
            {featureHighlights.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                style={{
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', gap: 8,
                }}
              >
                <div style={{
                  width: 46, height: 46, borderRadius: 12,
                  background: `${f.color}15`,
                  border: `1px solid ${f.color}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: f.color,
                }}>
                  {f.icon}
                </div>
                <span style={{ fontSize: '0.73rem', color: '#5A6A7A', fontWeight: 500, textAlign: 'center' }}>
                  {f.label}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ── Trust Footer ── */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32, flexWrap: 'wrap' }}>
          {[
            { icon: <Shield size={16} />, text: 'SSL Encrypted Payments' },
            { icon: <Star size={16} />,   text: 'Razorpay Secured' },
            { icon: <Check size={16} />,  text: 'Cancel anytime' },
          ].map((t, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8FA0B0', fontSize: '0.82rem' }}>
              <span style={{ color: '#00D4AA' }}>{t.icon}</span>
              {t.text}
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── Success Modal ── */}
      <AnimatePresence>
        {showSuccess && paidPlan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 9999,
              background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
            onClick={() => setShowSuccess(false)}
          >
            <motion.div
              initial={{ scale: 0.8, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{
                background: '#fff', borderRadius: 24, padding: '48px 40px',
                maxWidth: 420, width: '90%', textAlign: 'center',
                boxShadow: '0 24px 80px rgba(0,0,0,0.25)',
              }}
            >
              <div style={{
                width: 80, height: 80, borderRadius: '50%', margin: '0 auto 24px',
                background: paidPlan.gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontSize: '2rem',
                boxShadow: `0 10px 30px ${paidPlan.glowColor}`,
              }}>
                🎉
              </div>
              <h2 className="font-head" style={{ fontSize: '1.6rem', marginBottom: 10, color: '#1A2B3C' }}>
                Welcome to {paidPlan.name}!
              </h2>
              <p style={{ color: '#5A6A7A', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: 28 }}>
                Your payment was successful. Your <strong>{paidPlan.name} plan</strong> is now active.
                Enjoy unlimited access to all MediScan AI features.
              </p>
              <button
                id="btn-success-close"
                onClick={() => setShowSuccess(false)}
                style={{
                  padding: '12px 32px', borderRadius: 12, border: 'none',
                  background: paidPlan.gradient, color: '#fff',
                  fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem',
                  boxShadow: `0 6px 18px ${paidPlan.glowColor}`,
                }}
              >
                Start Exploring →
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  )
}
