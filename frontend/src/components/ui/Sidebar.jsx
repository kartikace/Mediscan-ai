import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, FileText, MessageCircle, Pill, AlertTriangle,
  TrendingUp, Brain, Apple, Syringe, Users, Star, Activity,
  Stethoscope, X, Zap, LogOut, Headset, User, Clock, Network, Shield, CreditCard
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useT } from '../../hooks/useT'
import Logo from './Logo'

export default function Sidebar({ open, onClose }) {
  const { pathname } = useLocation()
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()
  const t = useT()

  // Nav items use translation keys
  const FLAT_NAV = [
    { icon: LayoutDashboard, key: 'nav_dashboard',         path: '/dashboard' },
    { icon: Clock,           key: 'nav_daily_briefing',    path: '/briefing' },
    { icon: FileText,        key: 'nav_report_analyzer',   path: '/report' },
    { icon: MessageCircle,   key: 'nav_symptom_checker',   path: '/symptoms' },
    { icon: Pill,            key: 'nav_medicines',         path: '/medicines' },
    { icon: AlertTriangle,   key: 'nav_drug_interactions', path: '/interactions' },
    { icon: TrendingUp,      key: 'nav_health_trends',     path: '/trends' },
    { icon: Brain,           key: 'nav_mental_health',     path: '/mental' },
    { icon: Apple,           key: 'nav_nutrition',         path: '/nutrition' },
    { icon: Syringe,         key: 'nav_vaccination',       path: '/vaccines' },
    { icon: Users,           key: 'nav_family_vault',      path: '/family' },
    { icon: Star,            key: 'nav_health_fingerprint',path: '/fingerprint' },
    { icon: Activity,        key: 'nav_second_opinion',    path: '/second-opinion' },
    { icon: Stethoscope,     key: 'nav_doctor_finder',     path: '/doctors' },
    { icon: Headset,         key: 'nav_account_support',   path: '/support' },
    { icon: User,            key: 'nav_my_profile',        path: '/account' },
    { icon: CreditCard,      key: 'nav_pricing',           path: '/pricing' },
    { icon: Network,         key: 'nav_architecture',      path: '/architecture' },
    { icon: Shield,          key: 'nav_security',          path: '/security' },
  ]

  const GROUPS = [
    { sectionKey: 'nav_core',           items: FLAT_NAV.slice(0, 4) },
    { sectionKey: 'nav_health_modules', items: FLAT_NAV.slice(4, 8) },
    { sectionKey: 'nav_lifestyle',      items: FLAT_NAV.slice(8, 12) },
    { sectionKey: 'nav_tools',          items: FLAT_NAV.slice(12) },
  ]

  const handleLogout = () => { logout(); navigate('/login') }

  const content = (
    <div style={{
      width: 260, height: '100vh', position: 'fixed', top: 0, left: 0,
      display: 'flex', flexDirection: 'column', zIndex: 50, overflowY: 'auto',
      background: '#FFFFFF',
      borderRight: '1px solid rgba(0,102,204,0.1)',
      boxShadow: '2px 0 16px rgba(26,43,60,0.06)',
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 20px 14px',
        borderBottom: '1px solid rgba(0,102,204,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Link to="/" style={{ textDecoration: 'none' }}>
          <Logo size={36} />
        </Link>
        <button onClick={onClose} className="sidebar-close-btn" style={{
          background: 'none', border: '1px solid rgba(0,102,204,0.15)',
          borderRadius: 8, padding: 6, cursor: 'pointer', color: '#5A6A7A',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <X size={16} />
        </button>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '14px 10px', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
        {GROUPS.map(({ sectionKey, items }) => (
          <div key={sectionKey} style={{ marginBottom: 22 }}>
            <p style={{
              padding: '0 8px', marginBottom: 6,
              fontFamily: 'var(--font-mono)', fontSize: '0.58rem',
              letterSpacing: '2px', textTransform: 'uppercase', color: '#B0BEC5',
            }}>{t(sectionKey)}</p>
            {items.map(({ icon: Icon, key, path }) => {
              const isActive = pathname === path
              return (
                <Link key={path + key} to={path} style={{ textDecoration: 'none' }} onClick={onClose}>
                  <motion.div
                    whileHover={{ x: 2 }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '9px 10px', borderRadius: 9, marginBottom: 2,
                      background: isActive ? 'rgba(0,102,204,0.1)' : 'transparent',
                      border: `1px solid ${isActive ? 'rgba(0,102,204,0.25)' : 'transparent'}`,
                      transition: 'all 0.15s', cursor: 'pointer',
                      minHeight: 40,
                    }}
                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(0,102,204,0.05)' }}
                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
                  >
                    <Icon size={15} style={{ color: isActive ? '#0066CC' : '#7A8FA0', flexShrink: 0 }} />
                    <span style={{
                      fontSize: '0.83rem',
                      fontFamily: 'var(--font-body)',
                      color: isActive ? '#0066CC' : '#4A5E70',
                      fontWeight: isActive ? 600 : 400,
                    }}>{t(key)}</span>
                    {isActive && (
                      <div style={{
                        marginLeft: 'auto', width: 6, height: 6,
                        borderRadius: '50%', background: '#0066CC',
                        boxShadow: '0 0 6px rgba(0,102,204,0.5)',
                      }} />
                    )}
                  </motion.div>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Emergency + Logout */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
        <Link to="/emergency" style={{ textDecoration: 'none' }} onClick={onClose}>
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '11px 14px', borderRadius: 11, cursor: 'pointer',
              background: 'linear-gradient(135deg, rgba(217,48,37,0.1), rgba(217,48,37,0.05))',
              border: '1px solid rgba(217,48,37,0.3)',
              minHeight: 44,
            }}>
            <Zap size={16} style={{ color: '#D93025' }} />
            <div>
              <div className="font-head" style={{ fontSize: '0.82rem', color: '#D93025', fontWeight: 700 }}>{t('nav_emergency')}</div>
              <div style={{ fontSize: '0.65rem', color: 'rgba(217,48,37,0.7)' }}>{t('nav_emergency_sub')}</div>
            </div>
            <div className="emergency-pulse" style={{
              width: 8, height: 8, borderRadius: '50%',
              background: '#D93025', marginLeft: 'auto',
            }} />
          </motion.div>
        </Link>
        <div style={{ marginTop: 12 }}>
          <button
            onClick={handleLogout}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 8, cursor: 'pointer',
              background: 'transparent', border: '1px solid rgba(0,102,204,0.15)',
              color: '#5A6A7A', fontSize: '0.75rem', fontWeight: 600, transition: 'all 0.2s',
              minHeight: 40,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,102,204,0.05)'; e.currentTarget.style.color = '#1A2B3C' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#5A6A7A' }}
          >
            <LogOut size={14} /> {t('nav_logout')}
          </button>
        </div>
        <div style={{ textAlign: 'center', marginTop: 10 }}>
          <span style={{ fontSize: '0.6rem', color: '#B0BEC5' }}>v2.0 • MediScan AI © 2025</span>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <div className="sidebar-desktop" style={{ width: 260, flexShrink: 0 }}>
        {content}
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={onClose}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 49, backdropFilter: 'blur(2px)' }} />
            <motion.div initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              style={{ position: 'fixed', inset: 0, right: 'auto', zIndex: 50, width: 260 }}>
              {content}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <style>{`
        @media (min-width: 769px) {
          .sidebar-desktop { display: block; }
          .sidebar-close-btn { display: none !important; }
        }
        @media (max-width: 768px) {
          .sidebar-desktop { display: none !important; }
          .sidebar-close-btn { display: flex !important; }
        }
      `}</style>
    </>
  )
}
