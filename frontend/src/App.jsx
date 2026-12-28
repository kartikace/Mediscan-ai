import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy, useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import LoadingScreen from './components/3d/LoadingScreen'
import ProtectedRoute from './components/ui/ProtectedRoute'
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConsentModal from './components/dpdp/ConsentModal'
import { useAuthStore } from './store/authStore'
import { hasRequiredConsents } from './lib/consent-api'

// Lazy load pages for performance
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Landing = lazy(() => import('./pages/Landing'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/TermsOfService'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const ReportAnalyzer = lazy(() => import('./pages/ReportAnalyzer'))
const SymptomChecker = lazy(() => import('./pages/SymptomChecker'))
const MedicineRecommender = lazy(() => import('./pages/MedicineRecommender'))
const DrugInteractions = lazy(() => import('./pages/DrugInteractions'))
const HealthTrends = lazy(() => import('./pages/HealthTrends'))
const MentalHealth = lazy(() => import('./pages/MentalHealth'))
const NutritionAdvisor = lazy(() => import('./pages/NutritionAdvisor'))
const VaccinationTracker = lazy(() => import('./pages/VaccinationTracker'))
const SecondOpinion = lazy(() => import('./pages/SecondOpinion'))
const FamilyVault = lazy(() => import('./pages/FamilyVault'))
const Emergency = lazy(() => import('./pages/Emergency'))
const DoctorFinder = lazy(() => import('./pages/DoctorFinder'))
const HealthFingerprint = lazy(() => import('./pages/HealthFingerprint'))
const Support = lazy(() => import('./pages/Support'))
const Account = lazy(() => import('./pages/Account'))
const DailyBriefing = lazy(() => import('./pages/DailyBriefing'))
const NotFound = lazy(() => import('./pages/NotFound'))
const SecurityAcknowledgments = lazy(() => import('./pages/SecurityAcknowledgments'))
const Architecture = lazy(() => import('./pages/Architecture'))
const SecurityDashboard = lazy(() => import('./pages/SecurityDashboard'))
const Pricing = lazy(() => import('./pages/Pricing'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const BackendMonitor = lazy(() => import('./pages/BackendMonitor'))

/**
 * DPDP Act 2023 — Consent Gate
 * Wraps protected routes and shows ConsentModal if required consents are missing.
 * Required consents: symptom_processing + report_storage
 */
function ConsentGate({ children }) {
  const user = useAuthStore(state => state.user)
  const [consentChecked, setConsentChecked] = useState(false)
  const [needsConsent, setNeedsConsent] = useState(false)

  useEffect(() => {
    if (!user) { setConsentChecked(true); return }
    hasRequiredConsents()
      .then(ok => { setNeedsConsent(!ok); setConsentChecked(true) })
      .catch(() => setConsentChecked(true))
  }, [user])

  if (!consentChecked) return <LoadingScreen />
  if (needsConsent) return (
    <ConsentModal onComplete={() => setNeedsConsent(false)} />
  )
  return children
}

/**
 * Fix #9: AdminRoute — restricts access to admin-only pages.
 * Only the configured admin email can access these routes.
 */
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'ankitajewellers71@gmail.com'
function AdminRoute({ children }) {
  const user = useAuthStore(state => state.user)
  const isAuth = useAuthStore(state => state.isAuthenticated)
  if (!isAuth || !user) return <Navigate to="/login" replace />
  if (user.email !== ADMIN_EMAIL) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  const initAuth = useAuthStore((state) => state.initAuth)

  useEffect(() => {
    initAuth()
    
    // Fallback: clear any stuck 404 redirects that might be causing ghost routing
    if (sessionStorage.getItem('__404_redirect')) {
      sessionStorage.removeItem('__404_redirect')
    }
  }, [initAuth])

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#FFFFFF',
              color: '#1A2B3C',
              border: '1px solid rgba(0,102,204,0.15)',
              boxShadow: '0 4px 12px rgba(26,43,60,0.08)',
              fontFamily: 'Inter, sans-serif',
            }
          }}
        />
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/security-acknowledgments" element={<SecurityAcknowledgments />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          
          {/* Protected Routes — wrapped with ConsentGate (DPDP Act 2023) */}
          <Route path="/dashboard" element={<ProtectedRoute><ConsentGate><Dashboard /></ConsentGate></ProtectedRoute>} />
          <Route path="/report" element={<ProtectedRoute><ConsentGate><ReportAnalyzer /></ConsentGate></ProtectedRoute>} />
          <Route path="/symptoms" element={<ProtectedRoute><ConsentGate><SymptomChecker /></ConsentGate></ProtectedRoute>} />
          <Route path="/medicines" element={<ProtectedRoute><ConsentGate><MedicineRecommender /></ConsentGate></ProtectedRoute>} />
          <Route path="/interactions" element={<ProtectedRoute><ConsentGate><DrugInteractions /></ConsentGate></ProtectedRoute>} />
          <Route path="/trends" element={<ProtectedRoute><ConsentGate><HealthTrends /></ConsentGate></ProtectedRoute>} />
          <Route path="/mental" element={<ProtectedRoute><ConsentGate><MentalHealth /></ConsentGate></ProtectedRoute>} />
          <Route path="/nutrition" element={<ProtectedRoute><ConsentGate><NutritionAdvisor /></ConsentGate></ProtectedRoute>} />
          <Route path="/vaccines" element={<ProtectedRoute><ConsentGate><VaccinationTracker /></ConsentGate></ProtectedRoute>} />
          <Route path="/second-opinion" element={<ProtectedRoute><ConsentGate><SecondOpinion /></ConsentGate></ProtectedRoute>} />
          <Route path="/family" element={<ProtectedRoute><ConsentGate><FamilyVault /></ConsentGate></ProtectedRoute>} />
          <Route path="/emergency" element={<ProtectedRoute><ConsentGate><Emergency /></ConsentGate></ProtectedRoute>} />
          <Route path="/doctors" element={<ProtectedRoute><ConsentGate><DoctorFinder /></ConsentGate></ProtectedRoute>} />
          <Route path="/fingerprint" element={<ProtectedRoute><ConsentGate><HealthFingerprint /></ConsentGate></ProtectedRoute>} />
          <Route path="/support" element={<ProtectedRoute><ConsentGate><Support /></ConsentGate></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><ConsentGate><Account /></ConsentGate></ProtectedRoute>} />
          <Route path="/briefing" element={<ProtectedRoute><ConsentGate><DailyBriefing /></ConsentGate></ProtectedRoute>} />
          <Route path="/architecture" element={<ProtectedRoute><Architecture /></ProtectedRoute>} />
          <Route path="/security" element={<ProtectedRoute><SecurityDashboard /></ProtectedRoute>} />
          <Route path="/pricing" element={<ProtectedRoute><Pricing /></ProtectedRoute>} />
          <Route path="/admin/monitor" element={<AdminRoute><BackendMonitor /></AdminRoute>} />
          
          <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
