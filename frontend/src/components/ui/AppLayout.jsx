import { useState } from 'react'
import Sidebar from './Sidebar'
import { Menu, Zap, Bell, LayoutDashboard, FileText, User } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useT } from '../../hooks/useT'

function MobileBottomNav() {
  const { pathname } = useLocation()
  const t = useT()

  const navItems = [
    { icon: LayoutDashboard, labelKey: 'nav_dashboard', path: '/dashboard' },
    { icon: FileText,        labelKey: 'nav_report_analyzer', path: '/report' },
    { icon: Zap,             labelKey: 'nav_emergency', path: '/emergency', danger: true },
    { icon: User,            labelKey: 'nav_my_profile', path: '/account' },
  ]

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {navItems.map(({ icon: Icon, labelKey, path, danger }) => {
        const isActive = pathname === path
        return (
          <Link key={path} to={path} className="mobile-bottom-nav-item" style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: 3, textDecoration: 'none', flex: 1, padding: '8px 4px',
            color: danger ? (isActive ? '#D93025' : 'rgba(217,48,37,0.6)') : (isActive ? '#0066CC' : '#8FA0B0'),
            borderTop: isActive ? `2px solid ${danger ? '#D93025' : '#0066CC'}` : '2px solid transparent',
            background: isActive ? (danger ? 'rgba(217,48,37,0.04)' : 'rgba(0,102,204,0.04)') : 'transparent',
            transition: 'all 0.2s',
          }}>
            <Icon size={20} />
            <span style={{ fontSize: '0.62rem', fontWeight: isActive ? 700 : 400, fontFamily: 'var(--font-head)' }}>
              {t(labelKey)}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

export default function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const t = useT()

  return (
    <div className="app-layout" style={{ display: 'flex', minHeight: '100vh', background: '#FFFFFF' }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main content area */}
      <div className="main-content-area" style={{
        flex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column',
        minWidth: 0,
      }}>
        {/* Top Header */}
        <header className="top-header" style={{
          position: 'sticky', top: 0, zIndex: 40,
          background: '#FFFFFF',
          borderBottom: '1px solid rgba(0,102,204,0.1)',
          boxShadow: '0 1px 8px rgba(26,43,60,0.06)',
          padding: '0 28px',
          height: 56,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          {/* Mobile hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            id="mobile-hamburger-btn"
            className="mobile-menu-btn"
            aria-label="Open menu"
            style={{
              display: 'none', background: 'transparent',
              border: '1px solid rgba(0,102,204,0.15)',
              borderRadius: 8, padding: 8, cursor: 'pointer', color: '#5A6A7A',
              alignItems: 'center', justifyContent: 'center',
              minWidth: 44, minHeight: 44, flexShrink: 0,
            }}>
            <Menu size={20} />
          </button>

          {/* Brand tag */}
          <div style={{ flex: 1, overflow: 'hidden', minWidth: 0 }}>
            <span className="brand-tag" style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.62rem',
              letterSpacing: '2px', color: '#8FA0B0',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              display: 'block',
            }}>
              {t('header_brand')}
            </span>
          </div>

          {/* Right: Bell + Emergency */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button style={{
              background: 'transparent', border: '1px solid rgba(0,102,204,0.15)',
              borderRadius: 8, padding: '6px 10px', cursor: 'pointer', color: '#7A8FA0',
              display: 'flex', alignItems: 'center', transition: 'all 0.2s',
              minWidth: 44, minHeight: 44,
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,102,204,0.35)'; e.currentTarget.style.color = '#0066CC' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,102,204,0.15)'; e.currentTarget.style.color = '#7A8FA0' }}
              title="Notifications"
            >
              <Bell size={15} />
            </button>

            <Link to="/emergency" style={{ textDecoration: 'none' }} className="header-emergency-btn">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                style={{
                  background: 'linear-gradient(135deg, rgba(217,48,37,0.1), rgba(217,48,37,0.06))',
                  border: '1px solid rgba(217,48,37,0.3)',
                  borderRadius: 8, padding: '6px 14px', cursor: 'pointer',
                  color: '#D93025', fontFamily: 'var(--font-head)',
                  fontSize: '0.78rem', fontWeight: 700,
                  display: 'flex', alignItems: 'center', gap: 6,
                  minHeight: 44, whiteSpace: 'nowrap',
                }}>
                <Zap size={13} />
                <span className="emergency-label">EMERGENCY</span>
              </motion.button>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="app-main-content" style={{
          padding: '28px 32px',
          maxWidth: 1320, margin: '0 auto',
          width: '100%', flex: 1,
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}>
          {children}
        </main>

        {/* Footer — hidden on mobile (bottom nav replaces it) */}
        <div className="app-footer desktop-only-footer" style={{
          padding: '10px 32px',
          background: '#FFFFFF',
          borderTop: '1px solid rgba(0,102,204,0.08)',
          textAlign: 'center',
        }}>
          <span style={{ fontSize: '0.7rem', color: '#8FA0B0' }}>
            {t('common_footer_disclaimer')}
          </span>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      <style>{`
        /* Desktop: sidebar visible, no hamburger, no bottom nav */
        @media (min-width: 769px) {
          .mobile-menu-btn { display: none !important; }
          .main-content-area { margin-left: 0; }
          .mobile-bottom-nav { display: none !important; }
          .desktop-only-footer { display: block; }
        }

        /* Mobile: hamburger visible, no margin for sidebar, show bottom nav */
        @media (max-width: 768px) {
          .mobile-menu-btn { display: flex !important; }
          .main-content-area {
            margin-left: 0 !important;
            padding-bottom: 64px; /* space for bottom nav */
          }
          .top-header { padding: 0 14px !important; height: auto !important; min-height: 52px; }
          .brand-tag { font-size: 0.5rem !important; letter-spacing: 1px !important; }
          .emergency-label { display: none; }
          .header-emergency-btn { display: none !important; }
          .app-main-content { padding: 16px 14px !important; max-width: 100% !important; }
          .desktop-only-footer { display: none !important; }

          /* Mobile bottom nav styles */
          .mobile-bottom-nav {
            display: flex !important;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 50;
            background: #FFFFFF;
            border-top: 1px solid rgba(0,102,204,0.12);
            box-shadow: 0 -4px 16px rgba(26,43,60,0.08);
            height: 64px;
            align-items: stretch;
          }
        }

        @media (max-width: 480px) {
          .app-main-content { padding: 12px 10px !important; }
          .mobile-bottom-nav { height: 60px; }
          .main-content-area { padding-bottom: 60px; }
        }
      `}</style>
    </div>
  )
}
