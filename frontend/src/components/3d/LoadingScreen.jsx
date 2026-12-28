import { useRef, useEffect } from 'react'
import { motion } from 'framer-motion'

// CSS 3D Loading Screen — works on all devices without WebGL
export default function LoadingScreen() {
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'var(--navy)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      zIndex: 9999
    }}>
      {/* Morphing logo */}
      <motion.div
        style={{ position: 'relative', width: 100, height: 100, marginBottom: 32 }}
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      >
        {/* Outer ring */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          border: '2px solid rgba(0,212,170,0.3)',
          boxShadow: '0 0 20px rgba(0,212,170,0.2)'
        }} />
        {/* Inner cross */}
        <motion.div
          style={{ position: 'absolute', inset: '20%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <svg viewBox="0 0 40 40" style={{ width: '100%', height: '100%' }}>
            <rect x="16" y="4" width="8" height="32" rx="4" fill="var(--teal)" />
            <rect x="4" y="16" width="32" height="8" rx="4" fill="var(--teal)" />
          </svg>
        </motion.div>
        {/* Orbiting dot */}
        <motion.div
          style={{
            position: 'absolute', width: 10, height: 10,
            background: 'var(--teal)', borderRadius: '50%',
            top: '50%', left: '50%',
            boxShadow: '0 0 12px var(--teal)',
            transformOrigin: '0 -45px',
            marginLeft: -5, marginTop: -5,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      </motion.div>

      <motion.h1
        className="font-head gradient-text"
        style={{ fontSize: '1.8rem', letterSpacing: '3px', marginBottom: 8 }}
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        MEDISCAN AI
      </motion.h1>
      <p className="text-muted font-mono" style={{ fontSize: '0.8rem', letterSpacing: '2px' }}>
        INITIALIZING MEDICAL AI...
      </p>

      {/* Progress bar */}
      <div style={{ width: 200, height: 2, background: 'rgba(255,255,255,0.1)', borderRadius: 1, marginTop: 24 }}>
        <motion.div
          style={{ height: '100%', background: 'var(--teal)', borderRadius: 1, boxShadow: '0 0 8px var(--teal)' }}
          animate={{ width: ['0%', '100%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </div>
  )
}
