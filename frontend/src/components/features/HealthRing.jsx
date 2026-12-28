// HealthRing — Animated circular health score ring
export default function HealthRing({ score = 72, size = 140, strokeWidth = 10, color }) {
  const radius = (size - strokeWidth * 2) / 2
  const circumference = 2 * Math.PI * radius
  const clampedScore = Math.max(0, Math.min(100, score))
  const offset = circumference - (clampedScore / 100) * circumference

  const getColor = () => {
    if (color) return color
    if (score >= 80) return '#1B8A4A'   // excellent — medical green
    if (score >= 60) return '#0066CC'   // good — medical blue
    if (score >= 40) return '#E67E00'   // moderate — amber
    return '#D93025'                    // low — alert red
  }

  const ringColor = getColor()

  return (
    <div style={{
      width: size,
      height: size,
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          stroke="rgba(0, 102, 204, 0.1)"
          fill="transparent"
        />
        {/* Glow circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth + 4}
          fill="transparent"
          stroke={ringColor}
          opacity={0.08}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)',
            filter: `blur(6px)`,
          }}
        />
        {/* Main ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          stroke={ringColor}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)',
            filter: `drop-shadow(0 0 6px ${ringColor})`,
          }}
        />
      </svg>
      {/* Center text */}
      <div style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
      }}>
        <div style={{
          fontFamily: 'var(--font-head)',
          fontWeight: 800,
          fontSize: size * 0.2,
          color: ringColor,
          lineHeight: 1,
          textShadow: `0 0 16px ${ringColor}60`,
        }}>
          {clampedScore}
        </div>
        <div style={{ fontSize: size * 0.08, color: 'var(--gray)', fontFamily: 'var(--font-mono)' }}>
          /100
        </div>
      </div>
    </div>
  )
}
