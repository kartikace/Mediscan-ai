import { useState } from 'react'
import { motion } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { useAuthStore } from '../store/authStore'
import { useLangStore } from '../store/langStore'
import { useT } from '../hooks/useT'
import { LANGUAGES } from '../lib/i18n'
import { User, Mail, Download, LogOut, Shield, Calendar, MapPin, Eye, EyeOff, Globe, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { deleteAccount } from '../lib/api'
import { supabase } from '../lib/supabase'

export default function Account() {
  const { user, logout } = useAuthStore()
  const { lang, setLang } = useLangStore()
  const t = useT()
  const navigate = useNavigate()
  const [downloading, setDownloading] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [changing, setChanging] = useState(false)

  const getStrengthProps = (pass) => {
    if (!pass) return { label: '', color: 'transparent', width: '0%' }
    let score = 0
    if (pass.length >= 8) score++
    if (/[A-Z]/.test(pass)) score++
    if (/[0-9]/.test(pass)) score++
    if (/[^A-Za-z0-9]/.test(pass)) score++

    if (score <= 1) return { label: t('account_weak'),       color: '#D93025', width: '25%' }
    if (score === 2) return { label: t('account_medium'),    color: '#FF9900', width: '50%' }
    if (score === 3) return { label: t('account_strong'),    color: '#FFCC00', width: '75%' }
    return             { label: t('account_very_strong'), color: '#1B8A4A', width: '100%' }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!currentPassword || !newPassword || !confirmPassword)
      return toast.error('All fields are required')
    if (newPassword.length < 8) return toast.error('New password must be at least 8 characters')
    if (!/[A-Z]/.test(newPassword)) return toast.error('New password must contain at least one uppercase letter')
    if (!/[0-9]/.test(newPassword)) return toast.error('New password must contain at least one number')
    if (!/[^A-Za-z0-9]/.test(newPassword)) return toast.error('New password must contain at least one special character')
    if (newPassword !== confirmPassword) return toast.error('Confirm password does not match new password')

    setChanging(true)
    const toastId = toast.loading(t('account_updating'))
    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user?.email, password: currentPassword
      })
      if (verifyError) throw new Error('Incorrect current password. Please try again.')
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
      if (updateError) throw updateError
      toast.success('Password changed successfully! Logging out...', { id: toastId })
      await supabase.auth.signOut()
      logout()
      navigate('/login')
    } catch (err) {
      toast.error(err.message || 'Failed to change password', { id: toastId })
    } finally {
      setChanging(false)
    }
  }

  const handleLogout = () => { logout(); navigate('/login'); toast.success('Logged out successfully') }

  const handleDeleteAccount = async () => {
    if (window.confirm('Are you absolutely sure? All your medical reports, family data, and health history will be permanently deleted.')) {
      const toastId = toast.loading('Deleting account...')
      try {
        await deleteAccount()
        // Clear Supabase local session so user cannot login with cached credentials
        await supabase.auth.signOut()
        logout()
        navigate('/login')
        toast.error('Account permanently deleted.', { id: toastId })
      } catch (err) {
        toast.error(err.message || 'Failed to delete account. Please try again.', { id: toastId })
      }
    }
  }

  const downloadHealthData = async () => {
    setDownloading(true)
    const toastId = toast.loading('Generating health report...')
    try {
      const element = document.getElementById('account-details-card')
      const canvas = await html2canvas(element, { scale: 2 })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const imgProps = pdf.getImageProperties(imgData)
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
      pdf.save(`${user?.name || 'User'}_Health_Summary.pdf`)
      toast.success('Report downloaded!', { id: toastId })
    } catch (err) {
      console.error('PDF error:', err)
      toast.error('Failed to generate PDF', { id: toastId })
    } finally {
      setDownloading(false)
    }
  }

  const handleLangChange = (code) => {
    setLang(code)
    toast.success(t('account_language_saved'), { icon: '🌐' })
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">{t('account_title')}</span>
          </h1>
          <p className="text-muted">{t('account_subtitle')}</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
          {/* Main column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* ── Profile Info Card ── */}
            <div id="account-details-card" className="glass" style={{ padding: 32, position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 40 }}>
                <div style={{
                  width: 80, height: 80, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #0066CC, #00D4AA)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: '2rem', fontWeight: 700,
                  boxShadow: '0 8px 24px rgba(0,102,204,0.2)'
                }}>
                  {user?.name?.[0] || 'U'}
                </div>
                <div>
                  <h2 className="font-head" style={{ fontSize: '1.5rem', marginBottom: 4, color: '#1A2B3C' }}>{user?.name}</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#5A6A7A', fontSize: '0.9rem' }}>
                    <Shield size={14} style={{ color: '#00D4AA' }} />
                    {t('account_verified')}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_full_name')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#1A2B3C', fontWeight: 500 }}>
                      <User size={16} style={{ color: '#0066CC' }} />{user?.name}
                    </div>
                  </div>
                  <div>
                    <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_email')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#1A2B3C', fontWeight: 500 }}>
                      <Mail size={16} style={{ color: '#0066CC' }} />{user?.email}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_member_since')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#1A2B3C', fontWeight: 500 }}>
                      <Calendar size={16} style={{ color: '#0066CC' }} />{user?.memberSince}
                    </div>
                  </div>
                  <div>
                    <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_location')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#1A2B3C', fontWeight: 500 }}>
                      <MapPin size={16} style={{ color: '#0066CC' }} />New Delhi, India
                    </div>
                  </div>
                  <div>
                    <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_encryption')}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#1B8A4A', fontWeight: 600, fontSize: '0.85rem' }}>
                      <Shield size={16} />AES-256 Bit Secured
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 48, padding: 20, background: 'rgba(0,102,204,0.04)', borderRadius: 12, border: '1px solid rgba(0,102,204,0.1)' }}>
                <h3 className="font-head" style={{ fontSize: '1rem', color: '#0066CC', marginBottom: 8 }}>{t('account_privacy_title')}</h3>
                <p style={{ fontSize: '0.85rem', color: '#5A6A7A', lineHeight: 1.6 }}>{t('account_privacy_text')}</p>
              </div>
            </div>

            {/* ── Language Selector Card ── */}
            <motion.div
              className="glass"
              style={{ padding: 32 }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12,
                  background: 'linear-gradient(135deg, #0066CC, #00D4AA)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(0,102,204,0.25)',
                }}>
                  <Globe size={20} style={{ color: '#fff' }} />
                </div>
                <div>
                  <h3 className="font-head" style={{ fontSize: '1.1rem', color: '#1A2B3C', marginBottom: 2 }}>
                    {t('account_language_title')}
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: '#7A8FA0' }}>{t('account_language_sub')}</p>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                gap: 10,
                marginTop: 20,
              }}>
                {LANGUAGES.map((lng) => {
                  const isActive = lang === lng.code
                  return (
                    <motion.button
                      key={lng.code}
                      onClick={() => handleLangChange(lng.code)}
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '12px 14px', borderRadius: 12, border: 'none',
                        cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
                        background: isActive
                          ? 'linear-gradient(135deg, rgba(0,102,204,0.12), rgba(0,212,170,0.12))'
                          : 'rgba(0,102,204,0.04)',
                        boxShadow: isActive
                          ? '0 0 0 2px rgba(0,102,204,0.4), 0 4px 12px rgba(0,102,204,0.12)'
                          : '0 0 0 1px rgba(0,102,204,0.1)',
                      }}
                    >
                      <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>{lng.flag}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontSize: '0.82rem', fontWeight: 700,
                          color: isActive ? '#0066CC' : '#1A2B3C',
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        }}>{lng.native}</div>
                        <div style={{
                          fontSize: '0.68rem', color: isActive ? '#00A878' : '#8FA0B0',
                          marginTop: 1,
                        }}>{lng.label}</div>
                      </div>
                      {isActive && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          style={{
                            width: 20, height: 20, borderRadius: '50%',
                            background: 'linear-gradient(135deg, #0066CC, #00D4AA)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Check size={11} style={{ color: '#fff' }} />
                        </motion.div>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            </motion.div>

            {/* ── Change Password Card ── */}
            <div className="glass" style={{ padding: 32 }}>
              <h3 className="font-head" style={{ fontSize: '1.2rem', color: '#1A2B3C', marginBottom: 6 }}>{t('account_security_title')}</h3>
              <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: 24 }}>{t('account_security_sub')}</p>

              <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 500 }}>
                {/* Current */}
                <div>
                  <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_current_pass')}</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showCurrent ? 'text' : 'password'} className="input-glass" placeholder="••••••••" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} style={{ paddingRight: 40 }} />
                    <button type="button" onClick={() => setShowCurrent(!showCurrent)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8FA0B0', cursor: 'pointer' }}>
                      {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                {/* New */}
                <div>
                  <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_new_pass')}</label>
                  <div style={{ position: 'relative', marginBottom: 6 }}>
                    <input type={showNew ? 'text' : 'password'} className="input-glass" placeholder="••••••••" value={newPassword} onChange={e => setNewPassword(e.target.value)} style={{ paddingRight: 40 }} />
                    <button type="button" onClick={() => setShowNew(!showNew)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8FA0B0', cursor: 'pointer' }}>
                      {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {newPassword && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginBottom: 4 }}>
                        <span style={{ color: '#5A6A7A' }}>{t('account_pass_strength')}:</span>
                        <span style={{ fontWeight: 600, color: getStrengthProps(newPassword).color }}>{getStrengthProps(newPassword).label}</span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(0,0,0,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: getStrengthProps(newPassword).width, height: '100%', background: getStrengthProps(newPassword).color, transition: 'all 0.3s' }} />
                      </div>
                    </div>
                  )}
                </div>
                {/* Confirm */}
                <div>
                  <label className="font-mono" style={{ fontSize: '0.65rem', color: '#8FA0B0', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 8, display: 'block' }}>{t('account_confirm_pass')}</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showConfirm ? 'text' : 'password'} className="input-glass" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} style={{ paddingRight: 40 }} />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8FA0B0', cursor: 'pointer' }}>
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit" disabled={changing}
                  style={{ width: 'fit-content', padding: '12px 24px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #0066CC, #00D4AA)', color: '#fff', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(0,102,204,0.15)', marginTop: 8 }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'none'}
                >
                  {changing ? t('account_updating') : t('account_update_pass')}
                </button>
              </form>
            </div>
          </div>

          {/* ── Right column: Quick Actions ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="glass" style={{ padding: 24 }}>
              <h3 className="font-head" style={{ fontSize: '0.95rem', color: '#1A2B3C', marginBottom: 20 }}>{t('account_quick_actions')}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button
                  onClick={downloadHealthData} disabled={downloading}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '14px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0066CC, #0099DD)', color: '#fff', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,102,204,0.2)', transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'none'}
                >
                  <Download size={18} />{downloading ? t('account_downloading') : t('account_download_pdf')}
                </button>
                <button
                  onClick={handleLogout}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '14px', borderRadius: 12, border: '1px solid #D93025', background: 'transparent', color: '#D93025', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(217,48,37,0.05)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                >
                  <LogOut size={18} />{t('account_logout')}
                </button>
              </div>
            </div>

            <div className="glass" style={{ padding: 24, background: 'linear-gradient(135deg, #1A2B3C 0%, #001A33 100%)', color: '#fff', border: 'none', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Shield size={20} style={{ color: '#00D4AA' }} />
                <h4 className="font-head" style={{ fontSize: '0.9rem' }}>{t('account_security_status')}</h4>
              </div>
              <p style={{ fontSize: '0.8rem', opacity: 0.8, lineHeight: 1.5, marginBottom: 16 }}>{t('account_security_msg')}</p>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: '80%', height: '100%', background: '#00D4AA' }} />
              </div>
              <div style={{ marginTop: 8, textAlign: 'right', fontSize: '0.7rem', color: '#00D4AA', fontWeight: 600 }}>80% Secure</div>
            </div>

            <div className="glass" style={{ padding: 20, border: '1px solid rgba(217,48,37,0.2)', background: 'rgba(217,48,37,0.02)' }}>
              <h4 className="font-head" style={{ fontSize: '0.85rem', color: '#D93025', marginBottom: 8 }}>{t('account_danger_zone')}</h4>
              <p style={{ fontSize: '0.75rem', color: '#5A6A7A', lineHeight: 1.5, marginBottom: 12 }}>{t('account_danger_text')}</p>
              <button
                onClick={handleDeleteAccount}
                style={{ width: '100%', padding: '10px', borderRadius: 8, border: 'none', background: '#D93025', color: '#fff', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
              >
                {t('account_delete_btn')}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
