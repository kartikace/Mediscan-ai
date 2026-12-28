import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { Shield, Award, Mail } from 'lucide-react'
import Logo from '../components/ui/Logo'

export default function SecurityAcknowledgments() {
  useEffect(() => {
    document.title = 'Security Acknowledgments — MediScan AI'
  }, [])

  const researchers = [
    // Responsible disclosure hall of fame — add names here as researchers report
    // { name: 'Researcher Name', finding: 'XSS in symptom form', date: 'May 2026', severity: 'High' },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0f1e 0%, #0d1b3e 50%, #0a1628 100%)',
      fontFamily: "'Inter', -apple-system, sans-serif",
      padding: '40px 24px',
    }}>
      {/* Glow orbs */}
      <div style={{ position: 'fixed', top: '10%', left: '5%', width: 300, height: 300, background: 'radial-gradient(circle, rgba(0,102,204,0.12) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '10%', right: '5%', width: 250, height: 250, background: 'radial-gradient(circle, rgba(0,200,150,0.08) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 40 }}>
            <Logo size={32} />
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(0,102,204,0.2), rgba(0,200,150,0.15))',
              border: '1px solid rgba(0,102,204,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Shield size={24} style={{ color: '#0066CC' }} />
            </div>
            <div>
              <h1 style={{
                fontSize: 'clamp(1.6rem, 4vw, 2.2rem)', fontWeight: 800,
                background: 'linear-gradient(135deg, #ffffff, #a0c4ff)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                margin: 0,
              }}>Security Acknowledgments</h1>
              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.9rem', margin: '4px 0 0' }}>
                Hall of Fame — Responsible Disclosure
              </p>
            </div>
          </div>
        </motion.div>

        {/* Responsible Disclosure Policy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16, padding: 28, marginBottom: 24,
          }}
        >
          <h2 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 700, marginBottom: 14 }}>
            📋 Responsible Disclosure Policy
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.8, marginBottom: 14, fontSize: '0.9rem' }}>
            MediScan AI takes security seriously. We handle sensitive health data and are committed to
            protecting our users. If you discover a security vulnerability, we ask that you:
          </p>
          <ul style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 2, paddingLeft: 20, fontSize: '0.9rem', margin: '0 0 14px' }}>
            <li>Report it privately to <strong style={{ color: '#7bb8ff' }}>security@mediscanai.co.in</strong></li>
            <li>Give us reasonable time (72 hours) to acknowledge and 30 days to patch</li>
            <li>Do not exploit or publicly disclose the vulnerability before we fix it</li>
            <li>Do not access, modify, or delete user data</li>
            <li>Do not perform DoS attacks or automated scanning without permission</li>
          </ul>
          <p style={{ color: 'rgba(255,255,255,0.6)', lineHeight: 1.8, fontSize: '0.9rem', margin: 0 }}>
            In return, we commit to: acknowledging your report within 72 hours, keeping you informed
            of our progress, and crediting you here (with your permission) once the fix is live.
          </p>
        </motion.div>

        {/* Scope */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16, padding: 28, marginBottom: 24,
          }}
        >
          <h2 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 700, marginBottom: 14 }}>🎯 In Scope</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {[
              { domain: 'mediscanai.co.in', label: 'Main Website' },
              { domain: 'api.mediscanai.co.in', label: 'Backend API' },
              { domain: '*.mediscanai.co.in', label: 'All Subdomains' },
            ].map(item => (
              <div key={item.domain} style={{
                background: 'rgba(0,102,204,0.08)', border: '1px solid rgba(0,102,204,0.2)',
                borderRadius: 10, padding: '12px 16px',
              }}>
                <div style={{ color: '#7bb8ff', fontSize: '0.8rem', fontFamily: 'monospace', marginBottom: 4 }}>{item.domain}</div>
                <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>{item.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Hall of Fame */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16, padding: 28, marginBottom: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <Award size={20} style={{ color: '#FFB800' }} />
            <h2 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Hall of Fame</h2>
          </div>

          {researchers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🏆</div>
              <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.9rem', lineHeight: 1.7 }}>
                Be the first! Report a valid security vulnerability and<br />
                your name will appear here.
              </p>
              <a
                href="mailto:security@mediscanai.co.in"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16,
                  padding: '10px 20px', borderRadius: 10,
                  background: 'linear-gradient(135deg, #0066cc, #0044aa)',
                  color: '#fff', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600,
                }}
              >
                <Mail size={14} />
                Report a Vulnerability
              </a>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {researchers.map((r, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '12px 16px', background: 'rgba(255,184,0,0.06)',
                  border: '1px solid rgba(255,184,0,0.15)', borderRadius: 10,
                }}>
                  <div>
                    <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}>{r.name}</div>
                    <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.78rem', marginTop: 2 }}>{r.finding}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                      background: r.severity === 'Critical' ? 'rgba(200,0,0,0.2)' : r.severity === 'High' ? 'rgba(255,100,0,0.2)' : 'rgba(255,184,0,0.2)',
                      color: r.severity === 'Critical' ? '#ff6666' : r.severity === 'High' ? '#ff9966' : '#FFB800',
                    }}>{r.severity}</span>
                    <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem', marginTop: 4 }}>{r.date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Back link */}
        <div style={{ textAlign: 'center' }}>
          <Link to="/" style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.85rem', textDecoration: 'none' }}>
            ← Back to MediScan AI
          </Link>
        </div>
      </div>
    </div>
  )
}
