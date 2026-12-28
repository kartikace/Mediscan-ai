import React from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Logo from '../components/ui/Logo'

export default function TermsOfService() {
  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', padding: '40px 20px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 }}>
        <Link to="/" style={{ textDecoration: 'none' }}><Logo size={32} /></Link>
        <button onClick={() => window.close()} style={{ background: 'none', border: '1px solid rgba(0,102,204,0.2)', padding: '8px 16px', borderRadius: 20, cursor: 'pointer', color: '#0066CC', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
          <ArrowLeft size={16} /> Close Tab
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 800, margin: '0 auto' }}>
        <h1 className="font-head" style={{ fontSize: '2.2rem', marginBottom: 20, color: '#1A2B3C' }}>Terms of Service</h1>
        <div className="glass" style={{ padding: '40px', lineHeight: 1.7, color: '#4A5E70', borderRadius: 16 }}>
          <p style={{ marginBottom: 16 }}><strong>Version:</strong> v1.0 | <strong>Last updated:</strong> June 2026</p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>1. Acceptance of Terms</h2>
          <p style={{ marginBottom: 16 }}>
            By creating an account or using MediScan AI, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you must not use our platform. These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts of New Delhi, India.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>2. Not a Medical Device & AI Disclaimer</h2>
          <p style={{ marginBottom: 16 }}>
            <strong>MediScan AI is for educational and informational purposes only.</strong> It is NOT a medical device, nor does it provide medical diagnosis, treatment, or prescribe medication. MediScan AI is not regulated by CDSCO (Central Drugs Standard Control Organisation) as a medical device. You must never disregard professional medical advice or delay seeking it because of information provided by MediScan AI.
          </p>
          <p style={{ marginBottom: 16 }}>
            <strong>AI Disclaimer:</strong> The AI is an ASSISTANT, not a replacement for doctors. AI suggestions may be incorrect, incomplete, or not applicable to your specific situation (hallucinations). Never use AI output to self-diagnose or self-medicate. Always verify important health information with a qualified doctor. We do not store or use your data to train AI models without explicit separate consent. The emergency detection feature is not 100% accurate.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>3. Emergency Situations</h2>
          <p style={{ marginBottom: 16 }}>
            Do not rely on this app for emergency medical needs. In case of a medical emergency, immediately call your local emergency number (such as 108 or 112 in India) or visit the nearest hospital. Do not use this app while operating a vehicle or machinery.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>4. Prohibited Users & Age Policy</h2>
          <p style={{ marginBottom: 16 }}>
            You must be 18 years or older to use MediScan AI. Users under 18 require a parent or guardian account. You must not: use the platform for others without their consent, use it for illegal purposes, attempt to reverse engineer the AI, or submit false health data. Prohibited activities also include sharing account credentials, automated scraping, or using the output for commercial medical advice without a license.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>5. Data Privacy, Retention & DPDP Act 2023</h2>
          <p style={{ marginBottom: 16 }}>
            We are committed to protecting your privacy. We collect symptoms, reports, profile data, and usage data to provide personalized health information. Your data is stored securely using encryption on servers located strictly within India (Data Localization). We only share data with Razorpay for payments, and telemedicine partners only with your explicit consent. No one else.
          </p>
          <p style={{ marginBottom: 16 }}>
            <strong>Retention & Deletion:</strong> Health records are retained for the lifetime of your account plus 30 days after deletion. Usage logs are retained for 2 years. Payment records are retained for 7 years as required by Indian tax law. Anonymized aggregated data may be retained indefinitely for research. Upon account deletion request via the Privacy Dashboard, data will be deleted within 30 days and a confirmation email will be sent. In the event of a data breach, we will notify affected users within 72 hours. Our Grievance Officer (mediscanai) can be contacted at Mediscanai1107@gmail.com with a 30-day response time.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>6. Your Rights (DPDP Act 2023)</h2>
          <p style={{ marginBottom: 8 }}>Under the Digital Personal Data Protection Act 2023, you have the following rights:</p>
          <ol style={{ marginBottom: 16, paddingLeft: 20 }}>
            <li style={{ marginBottom: 6 }}><strong>Right to access:</strong> See all data we hold about you via the Privacy Dashboard.</li>
            <li style={{ marginBottom: 6 }}><strong>Right to correction:</strong> Fix incorrect data by editing your profile.</li>
            <li style={{ marginBottom: 6 }}><strong>Right to erasure:</strong> Delete your account and data via the settings page.</li>
            <li style={{ marginBottom: 6 }}><strong>Right to withdraw consent:</strong> Stop specific data processing via the Privacy Dashboard.</li>
            <li style={{ marginBottom: 6 }}><strong>Right to grievance:</strong> File a complaint with our Grievance Officer or the Data Protection Board.</li>
            <li style={{ marginBottom: 6 }}><strong>Right to nomination:</strong> Nominate someone to exercise your rights on your behalf by emailing support.</li>
          </ol>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>7. Payments & Refunds</h2>
          <p style={{ marginBottom: 16 }}>
            Subscription billing is securely processed via Razorpay. Subscriptions auto-renew unless cancelled. You may cancel anytime, and access will continue until the end of your current billing period. No refunds are provided for partial months, with exceptions only for technical failures on our end. If a payment fails, we will attempt 3 retries before your subscription is paused. GST is applicable as per Indian tax law (₹).
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>8. Intellectual Property</h2>
          <p style={{ marginBottom: 16 }}>
            All AI models, UI, and content are owned by MediScan AI. You retain ownership of your health data, and you grant us a limited license to process your data strictly for service delivery. You are not granted any license to use the MediScan AI brand or technology without explicit permission.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>9. Limitation of Liability</h2>
          <p style={{ marginBottom: 16 }}>
            Under no circumstances shall MediScan AI, its developers, or affiliates be liable for any direct, indirect, incidental, consequential, or punitive damages arising out of your use of or inability to use the application or its content. <strong>Our maximum liability shall not exceed the amount paid by you in the last 3 months or INR 500, whichever is lower.</strong> This limitation applies to the fullest extent permitted by applicable Indian law.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>10. Changes to Terms & Dispute Resolution</h2>
          <p style={{ marginBottom: 16 }}>
            We may update these terms with 30 days notice via email and in-app notification. Continued use after the notice period constitutes acceptance. If you disagree, you may delete your account before the effective date.
          </p>
          <p style={{ marginBottom: 16 }}>
            In the event of a dispute: First, contact our Grievance Officer (we have 30 days to resolve). Second, mediation under Indian law. Third, binding arbitration in New Delhi, India under the Arbitration and Conciliation Act, 1996. Class actions are waived; disputes must be individual.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>11. Grievance Officer</h2>
          <p style={{ marginBottom: 16 }}>
            In compliance with the DPDP Act 2023, you may contact our Grievance Officer to file a complaint. We will respond within 30 days of receiving your complaint. If unresolved, you may escalate to the Data Protection Board of India.
          </p>
          <div style={{ background: '#F8FAFC', padding: 16, borderRadius: 8, fontSize: '0.9rem' }}>
            <strong>Name:</strong> mediscanai<br />
            <strong>Email:</strong> Mediscanai1107@gmail.com<br />
            <strong>Response time:</strong> Within 30 days
          </div>
        </div>
      </motion.div>
    </div>
  )
}
