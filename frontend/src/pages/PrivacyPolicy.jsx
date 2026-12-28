import React from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Logo from '../components/ui/Logo'

export default function PrivacyPolicy() {
  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', padding: '40px 20px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 }}>
        <Link to="/" style={{ textDecoration: 'none' }}><Logo size={32} /></Link>
        <button onClick={() => window.close()} style={{ background: 'none', border: '1px solid rgba(0,102,204,0.2)', padding: '8px 16px', borderRadius: 20, cursor: 'pointer', color: '#0066CC', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
          <ArrowLeft size={16} /> Close Tab
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: 800, margin: '0 auto' }}>
        <h1 className="font-head" style={{ fontSize: '2.2rem', marginBottom: 20, color: '#1A2B3C' }}>Privacy Policy</h1>
        <div className="glass" style={{ padding: '40px', lineHeight: 1.7, color: '#4A5E70', borderRadius: 16 }}>
          <p style={{ marginBottom: 16 }}><strong>Effective Date:</strong> April 2026</p>
          
          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>1. Introduction</h2>
          <p style={{ marginBottom: 16 }}>
            Welcome to MediScan AI. We are committed to protecting your privacy and handling your data in an open and transparent manner. This policy explains what information we collect, how we use it, and your rights, especially concerning Sensitive Personal Data or Information (SPDI) under the IT Act 2000, SPDI Rules 2011, and the Digital Personal Data Protection (DPDP) Act 2023.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>2. Information We Collect</h2>
          <ul style={{ paddingLeft: 20, marginBottom: 16 }}>
            <li style={{ marginBottom: 8 }}><strong>Personal Information:</strong> Name, age, email address.</li>
            <li style={{ marginBottom: 8 }}><strong>Health Information (SPDI):</strong> Symptoms, medical reports, prescriptions, and conditions you provide to use our AI tools.</li>
            <li style={{ marginBottom: 8 }}><strong>Usage Data:</strong> Device info, interaction logs.</li>
          </ul>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>3. Why We Collect Data</h2>
          <p style={{ marginBottom: 16 }}>
            We collect the minimum required data necessary to provide personalized health information, report analysis, and symptom checking. Your data is not used for any other purposes.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>4. Data Storage and Security</h2>
          <p style={{ marginBottom: 16 }}>
            Your data is stored securely using encryption. We utilize Supabase as our secure database provider. We implement strict Role-Level Security (RLS) policies to ensure only authorized personnel have access. We do not sell your health data to third parties.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>5. Your Rights</h2>
          <p style={{ marginBottom: 16 }}>
            Under the DPDP Act 2023, you have the right to:
          </p>
          <ul style={{ paddingLeft: 20, marginBottom: 16 }}>
            <li style={{ marginBottom: 8 }}>Access the data we hold about you.</li>
            <li style={{ marginBottom: 8 }}>Correct any inaccurate information.</li>
            <li style={{ marginBottom: 8 }}>Delete your data permanently.</li>
            <li style={{ marginBottom: 8 }}>Withdraw your consent at any time.</li>
          </ul>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>6. Data Retention</h2>
          <p style={{ marginBottom: 16 }}>
            We keep your data only as long as you have an active account. If you choose to delete your account, your data will be permanently removed from our active databases.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>7. Third-Party Services</h2>
          <p style={{ marginBottom: 16 }}>
            We use verified third-party providers (such as Supabase for database management and AI API providers) strictly to power the core functionality of our application. These providers are bound by strict confidentiality agreements.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>8. Data Breach Notification</h2>
          <p style={{ marginBottom: 16 }}>
            In accordance with the DPDP Act 2023, in the unlikely event of a personal data breach, we will notify both the affected users and the Data Protection Board of India within the stipulated time frame. We employ stringent security measures to prevent such occurrences.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>9. Children's Data</h2>
          <p style={{ marginBottom: 16 }}>
            MediScan AI is not intended for direct use by individuals under the age of 18. Any health data pertaining to a minor (e.g., entered in the Family Vault) must be provided by a verifiable parent or legal guardian who consents to such data processing. We do not track, use for targeted advertising, or share data belonging to minors.
          </p>

          <h2 className="font-head" style={{ fontSize: '1.4rem', marginTop: 30, marginBottom: 12, color: '#1A2B3C' }}>10. Changes to this Policy</h2>
          <p style={{ marginBottom: 16 }}>
            We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Effective Date" at the top.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
