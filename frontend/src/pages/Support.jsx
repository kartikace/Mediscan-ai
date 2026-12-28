import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { supportChat } from '../lib/api'
import { Send, Loader, User, Bot, RotateCcw, Headset } from 'lucide-react'

export default function Support() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm your Account Support Assistant. I can help you manage your profile, subscription, family members, data, and security. How can I assist you today?",
    }
  ])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const chatEndRef = useRef(null)

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async (overrideInput = null) => {
    const textToSend = overrideInput !== null ? overrideInput : input
    if (!textToSend.trim()) return
    
    const userMsg = { role: 'user', content: textToSend }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setStreaming(true)

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }))
      const aiMsg = { role: 'assistant', content: '' }
      setMessages(prev => [...prev, aiMsg])

      await supportChat(textToSend, history, (chunk) => {
        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1] = { ...aiMsg, content: (updated[updated.length - 1].content || '') + chunk }
          return updated
        })
      })
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting to the support system. Please try again or contact support@mediscan.ai."
      }])
    } finally {
      setStreaming(false)
    }
  }

  const quickActions = [
    "Add Family Member",
    "Download My Health Data",
    "Cancel Subscription",
    "Switch to Hindi"
  ]

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
              <span className="gradient-text">Account Support</span>
            </h1>
            <p className="text-muted">Manage your profile, family, subscription, and data privacy</p>
          </div>
        </div>

        <div className="glass" style={{ height: 500, display: 'flex', flexDirection: 'column' }}>
          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 20px 10px' }}>
            {messages.map((msg, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                style={{
                  display: 'flex', gap: 10, marginBottom: 16,
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}>
                {msg.role === 'assistant' && (
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(0,212,170,0.15)', border: '1px solid rgba(0,212,170,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <Headset size={14} style={{ color: 'var(--teal)' }} />
                  </div>
                )}
                <div style={{
                  maxWidth: '75%', padding: '10px 14px', borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  background: msg.role === 'user' ? 'rgba(0,212,170,0.15)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${msg.role === 'user' ? 'rgba(0,212,170,0.3)' : 'var(--glass-border)'}`,
                }}>
                  <p style={{ fontSize: '0.88rem', lineHeight: 1.6, color: msg.role === 'user' ? 'var(--teal)' : 'var(--gray-light)', whiteSpace: 'pre-wrap' }}>
                    {msg.content}
                    {streaming && i === messages.length - 1 && msg.role === 'assistant' && (
                      <span style={{ display: 'inline-block', width: 6, height: 14, background: 'var(--teal)', marginLeft: 3, animation: 'blink 1s step-end infinite' }} />
                    )}
                  </p>
                </div>
                {msg.role === 'user' && (
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(0,212,170,0.1)', border: '1px solid rgba(0,212,170,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <User size={14} style={{ color: 'var(--teal)' }} />
                  </div>
                )}
              </motion.div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Actions */}
          <div style={{ padding: '8px 16px', display: 'flex', flexWrap: 'wrap', gap: 6, borderTop: '1px solid var(--glass-border)', background: 'rgba(0,0,0,0.2)' }}>
            {quickActions.map(action => (
              <button key={action} className="chip" style={{ fontSize: '0.72rem', padding: '4px 10px' }} onClick={() => sendMessage(action)} disabled={streaming}>
                {action}
              </button>
            ))}
          </div>

          {/* Input bar */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--glass-border)', display: 'flex', gap: 10 }}>
            <input className="input-glass" value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(null) } }}
              placeholder="Type your message here..."
              style={{ flex: 1 }} disabled={streaming} />
            <button className="btn-primary" onClick={() => sendMessage(null)} disabled={streaming || !input.trim()}
              style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: 5 }}>
              {streaming ? <Loader size={15} className="spin-fast" /> : <Send size={15} />}
            </button>
            <button onClick={() => { setMessages([{ role: 'assistant', content: "Hi! I'm your Account Support Assistant. I can help you manage your profile, subscription, family members, data, and security. How can I assist you today?" }]) }}
              style={{ background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: 9, padding: '0 12px', cursor: 'pointer', color: 'var(--gray)' }}>
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </motion.div>
    </AppLayout>
  )
}
