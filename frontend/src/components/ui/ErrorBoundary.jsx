import { Component } from 'react'

/**
 * MediScan AI — Global Error Boundary
 * Catches unhandled React render errors and shows a safe, branded page.
 * Never leaks stack traces or internal IDs to the user.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorId: null }
  }

  static getDerivedStateFromError() {
    // Generate a short anonymous error reference for support
    const errorId = Math.random().toString(36).slice(2, 8).toUpperCase()
    return { hasError: true, errorId }
  }

  componentDidCatch(error, info) {
    // Log to console only in dev; in production send to your error-tracking service
    if (import.meta.env.DEV) {
      console.error('[MediScan ErrorBoundary]', error, info)
    }
    // TODO: send to Sentry / LogRocket in production
    // import * as Sentry from '@sentry/react'
    // Sentry.captureException(error, { extra: info })
  }

  render() {
    if (!this.state.hasError) return this.props.children

    const { errorId } = this.state

    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0f1e 0%, #0d1b3e 50%, #0a1628 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Inter', -apple-system, sans-serif",
        padding: '2rem',
        textAlign: 'center',
      }}>
        {/* Glow orbs */}
        <div style={{
          position: 'fixed', top: '20%', left: '10%', width: 300, height: 300,
          background: 'radial-gradient(circle, rgba(204,0,0,0.1) 0%, transparent 70%)',
          borderRadius: '50%', pointerEvents: 'none',
        }} />
        <div style={{
          position: 'fixed', bottom: '20%', right: '10%', width: 250, height: 250,
          background: 'radial-gradient(circle, rgba(0,102,204,0.1) 0%, transparent 70%)',
          borderRadius: '50%', pointerEvents: 'none',
        }} />

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '3rem' }}>
          <div style={{
            width: 44, height: 44,
            background: 'linear-gradient(135deg, #0066cc, #00c896)',
            borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.4rem',
          }}>🩺</div>
          <span style={{
            fontSize: '1.3rem', fontWeight: 700,
            background: 'linear-gradient(135deg, #ffffff, #a0c4ff)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>MediScan AI</span>
        </div>

        {/* 500 */}
        <div style={{
          fontSize: 'clamp(5rem, 18vw, 8rem)',
          fontWeight: 900,
          lineHeight: 1,
          background: 'linear-gradient(135deg, #cc3300 0%, #ff6644 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          marginBottom: '1rem',
          letterSpacing: '-0.05em',
        }}>500</div>

        <h1 style={{ color: '#fff', fontSize: 'clamp(1.2rem, 3vw, 1.8rem)', fontWeight: 600, margin: '0 0 1rem' }}>
          Something went wrong
        </h1>

        <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '1rem', maxWidth: 420, lineHeight: 1.7, margin: '0 0 0.5rem' }}>
          An unexpected error occurred. Your data is safe — this is a display issue only.
        </p>

        {/* Anonymous error reference — safe to show, no internal info */}
        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem', marginBottom: '2.5rem', fontFamily: 'monospace' }}>
          Reference: ERR-{errorId}
        </p>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.href = '/' }}
            style={{
              padding: '0.85rem 2rem',
              background: 'linear-gradient(135deg, #0066cc, #0052a3)',
              color: '#fff', border: 'none', borderRadius: 12,
              fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(0,102,204,0.4)',
              transition: 'transform 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            🏠 Return Home
          </button>

          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '0.85rem 2rem',
              background: 'rgba(255,255,255,0.06)',
              color: '#fff', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12,
              fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer',
              backdropFilter: 'blur(10px)',
              transition: 'transform 0.2s, background 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.background = 'rgba(255,255,255,0.1)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)' }}
          >
            🔄 Try Again
          </button>
        </div>

        {/* Contact for security researchers */}
        <p style={{ marginTop: 40, fontSize: '0.75rem', color: 'rgba(255,255,255,0.25)' }}>
          Found a security issue?{' '}
          <a href="mailto:security@mediscanai.co.in" style={{ color: 'rgba(0,180,255,0.5)', textDecoration: 'none' }}>
            security@mediscanai.co.in
          </a>
        </p>
      </div>
    )
  }
}
