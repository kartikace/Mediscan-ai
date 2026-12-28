import React from 'react'

export default function Logo({ size = 40, showText = true, light = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: size,
        height: size,
        borderRadius: size * 0.25,
        background: '#001A33',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
      }}>
        {/* Background circuit lines (subtle) */}
        <div style={{
          position: 'absolute', width: '100%', height: 1, 
          background: 'rgba(0,212,170,0.2)', top: '50%', transform: 'translateY(-50%)' 
        }} />
        <div style={{
          position: 'absolute', width: 4, height: 4, borderRadius: '50%',
          background: 'rgba(0,212,170,0.4)', left: '20%', top: '50%', transform: 'translateY(-50%)'
        }} />
        <div style={{
          position: 'absolute', width: 4, height: 4, borderRadius: '50%',
          background: 'rgba(0,212,170,0.4)', right: '20%', top: '50%', transform: 'translateY(-50%)'
        }} />

        {/* Medical Cross */}
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 4V20M4 12H20" stroke="url(#logo-grad)" strokeWidth="4" strokeLinecap="round" />
          <defs>
            <linearGradient id="logo-grad" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00D4AA" />
              <stop offset="1" stopColor="#0099DD" />
            </linearGradient>
          </defs>
        </svg>

        {/* Pulse Line */}
        <svg style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} 
             width={size * 0.5} height={size * 0.3} viewBox="0 0 40 20" fill="none">
          <path d="M0 10H10L14 2L18 18L22 10H40" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span className="font-head" style={{ 
              fontSize: size * 0.5, 
              fontWeight: 800, 
              color: light ? '#FFFFFF' : '#003366',
              letterSpacing: '-0.5px'
            }}>Medi</span>
            <span className="font-head" style={{ 
              fontSize: size * 0.5, 
              fontWeight: 400, 
              color: '#00D4AA',
              letterSpacing: '-0.5px'
            }}>Scan</span>
          </div>
          <span style={{ 
            fontSize: size * 0.2, 
            color: light ? 'rgba(255,255,255,0.7)' : '#8FA0B0', 
            letterSpacing: '1px',
            textTransform: 'uppercase',
            fontWeight: 600
          }}>Your AI Doctor</span>
        </div>
      )}
    </div>
  )
}
