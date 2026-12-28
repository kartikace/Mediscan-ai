// NewsCard — Health news article card
import { ExternalLink } from 'lucide-react'
import { motion } from 'framer-motion'

const SOURCE_COLORS = {
  WHO: '#00B4D8',
  PubMed: '#7B61FF',
  NIH: '#00E676',
  ICMR: '#00D4AA',
  AIIMS: '#FFB74D',
  FDA: '#FF6B9D',
}

export default function NewsCard({ article, index = 0 }) {
  const color = SOURCE_COLORS[article.source] || 'var(--teal)'
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="glass glass-hover"
      style={{ padding: 16, cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
      onClick={() => article.url && window.open(article.url, '_blank', 'noopener')}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, ${color}, transparent)` }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className="badge" style={{
              background: `${color}22`,
              color,
              border: `1px solid ${color}44`,
              fontSize: '0.6rem',
              padding: '2px 8px',
            }}>
              {article.source || 'Health'}
            </span>
            <span className="font-mono text-muted" style={{ fontSize: '0.65rem' }}>
              {article.date || 'Recent'}
            </span>
          </div>
          <h4 style={{ fontFamily: 'var(--font-head)', fontSize: '0.87rem', marginBottom: 6, lineHeight: 1.4, color: 'var(--white)' }}>
            {article.title}
          </h4>
          {article.summary && (
            <p className="text-muted" style={{ fontSize: '0.78rem', lineHeight: 1.55 }}>
              {article.summary}
            </p>
          )}
        </div>
        {article.url && (
          <ExternalLink size={13} style={{ color: 'var(--gray)', flexShrink: 0, marginTop: 2 }} />
        )}
      </div>
      {article.tags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 10 }}>
          {article.tags.map((tag, i) => (
            <span key={i} style={{
              fontSize: '0.65rem',
              padding: '2px 8px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.05)',
              color: 'var(--gray)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}>
              #{tag}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  )
}
