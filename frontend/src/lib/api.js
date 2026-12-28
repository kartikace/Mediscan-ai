// ── MediScan AI — API Client v2.1 ────────────────────────────
// Requests go to /api/* on the same domain.
// Vercel proxy (vercel.json rewrites) silently forwards them to the backend.
// The real backend URL is never exposed in the browser.
const API_BASE = '/api'


// ── Core Auth Helpers ─────────────────────────────────────────
// Bug #11 fix: Moved from localStorage → sessionStorage
// sessionStorage clears on tab close and is not accessible by other tabs,
// reducing XSS token theft window compared to persistent localStorage.
const saveToken = (token) => sessionStorage.setItem('mediscan_token', token)
const getToken = () => sessionStorage.getItem('mediscan_token')
const removeToken = () => sessionStorage.removeItem('mediscan_token')

// ── API Retry Logic with Exponential Backoff ───────────────────
const apiCallWithRetry = async (url, options, maxRetries = 3) => {
    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await fetch(url, options)
            
            if (response.status === 429) {
                // Rate limited
                const waitTime = Math.pow(2, i) * 1000
                await new Promise(resolve => setTimeout(resolve, waitTime))
                continue
            }
            
            if (response.status === 503) {
                // Server overloaded
                await new Promise(resolve => setTimeout(resolve, 5000))
                continue
            }
            
            return response
            
        } catch (error) {
            if (i === maxRetries - 1) throw error
            await new Promise(resolve => setTimeout(resolve, 2000))
        }
    }
}

// ── Core HTTP Helpers ─────────────────────────────────────────
async function post(path, body, isFormData = false) {
  const token = getToken()
  const headers = isFormData ? {} : { 'Content-Type': 'application/json' }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await apiCallWithRetry(`${API_BASE}${path}`, {
    method: 'POST',
    headers,
    body: isFormData ? body : JSON.stringify(body),
  })
  
  if (response.status === 401) {
    removeToken()
    // window.location.href = '/login' // Optional: redirect on auth failure
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'API error')
  }
  return response.json()
}

async function get(path) {
  const token = getToken()
  const headers = {}
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await apiCallWithRetry(`${API_BASE}${path}`, { headers })
  
  if (response.status === 401) {
    removeToken()
  }

  if (!response.ok) throw new Error('Request failed')
  return response.json()
}

// ── Auth Endpoints ────────────────────────────────────────────
export const sendOTP = (email) => post('/auth/send-otp', { email })
export const verifyOTP = async (email, code) => {
  const data = await post('/auth/verify-otp', { email, code })
  if (data.access_token) {
    saveToken(data.access_token)
  }
  return data
}
export const logout = () => removeToken()
export const isAuthenticated = () => !!getToken()
export const deleteAccount = async () => {
  // First call the backend to delete auth account + all data
  const response = await fetch(`${API_BASE}/auth/account`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${getToken()}`
    }
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.detail || 'Failed to delete account')
  }
  // Only clear local token AFTER backend confirms deletion
  removeToken()
  return response
}
export const forgotPassword = (email, captchaToken = '') => post('/auth/forgot-password', { email, captcha_token: captchaToken })

// ── Report Analysis ───────────────────────────────────────────
export const analyzeReportText = (text) => {
  const fd = new FormData()
  fd.append('text', text)
  return post('/analyze/text', fd, true)
}

export const analyzeTextReport = analyzeReportText  // alias

export const analyzeReportImage = (formData) =>
  post('/analyze/image', formData, true)

export const analyzeImageReport = analyzeReportImage  // alias

export const compareReports = async (oldReport, newReport, token) => {
  // We can just use the post wrapper, but the spec says to do fetch directly or using standard logic.
  // We'll use the existing `post` which already adds the token.
  const fd = new FormData()
  fd.append('old_report', oldReport)
  fd.append('new_report', newReport)
  return post('/analyze/compare', fd, true)
}

// Callback-based SSE streaming — sends conversation_stage to drive gathering vs assessing
export async function* streamSymptomChat(message, history, conversationStage = 'gathering') {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  // Filter out empty messages (created during streaming) before sending history
  const cleanHistory = history.filter(m => m.content && m.content.trim().length > 0)

  const response = await fetch(`${API_BASE}/symptoms/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, history: cleanHistory, conversation_stage: conversationStage }),
  })
  if (!response.ok) throw new Error('Stream failed')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6)
        if (data === '[DONE]') return
        try {
          const parsed = JSON.parse(data)
          if (parsed.delta) yield parsed.delta
        } catch { }
      }
    }
  }
}

// Callback-based wrapper around streaming (simpler for components to use)
export async function symptomChat(message, history, onChunk, conversationStage = 'gathering') {
  try {
    for await (const chunk of streamSymptomChat(message, history, conversationStage)) {
      onChunk(chunk)
    }
  } catch {
    // fallback — non-streaming assess
    const res = await assessSymptoms(message, history)
    const text = res.next_action || res.message || 'Please describe more symptoms for a better assessment.'
    onChunk(text)
  }
}

export const assessSymptoms = (message, history = []) =>
  post('/symptoms/assess', { message, history })

// ── Support Chat (streaming SSE) ─────────────────────────────
export async function* streamSupportChat(message, history = []) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  // Filter out empty messages (created during streaming) before sending history
  const cleanHistory = (history || []).filter(m => m.content && m.content.trim().length > 0)

  const response = await fetch(`${API_BASE}/support/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, history: cleanHistory }),
  })
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}))
    throw new Error(errData.detail || 'Stream failed')
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6)
        if (data === '[DONE]') return
        try {
          const parsed = JSON.parse(data)
          if (parsed.delta) yield parsed.delta
        } catch { }
      }
    }
  }
}

export async function supportChat(message, history, onChunk) {
  try {
    for await (const chunk of streamSupportChat(message, history)) {
      onChunk(chunk)
    }
  } catch (err) {
    console.error('Support chat stream failed:', err)
    onChunk('Support system is temporarily unavailable. Please try again later.')
  }
}


// ── Emergency ─────────────────────────────────────────────────
export const checkEmergency = (message) =>
  post('/emergency/check', { message })

// ── Medicines ─────────────────────────────────────────────────
export const recommendMedicines = (condition, patientAge = 30, existingConditions = [], currentMeds = []) =>
  post('/medicines/recommend', {
    condition,
    patient_age: patientAge,
    existing_conditions: existingConditions,
    current_medicines: currentMeds,
  })

// ── Drug Interactions ─────────────────────────────────────────
export const checkInteractions = (medicines) =>
  post('/interactions/check', { medicines })

// ── Health Trends ─────────────────────────────────────────────
export const analyzeTrend = (parameter, values, unit = '') =>
  post('/trends/analyze', { parameter, values, unit })

export const calculateRiskScore = (data) =>
  post('/trends/risk-score', data)

// ── Mental Health ─────────────────────────────────────────────
export const getMentalHealthQuestions = (type) =>
  get(`/mental/questions/${type}`)

export const assessMentalHealth = (assessment_type, scores, message = '') =>
  post('/mental/assess', { assessment_type, scores, message })

export const mentalHealthChat = (messages) =>
  post('/mental/chat', { messages })

// ── Second Opinion ────────────────────────────────────────────
export const getSecondOpinion = (prescription_text) =>
  post('/second-opinion/review', { prescription_text })

export const getSecondOpinionImage = (formData) =>
  post('/second-opinion/review-image', formData, true)

// ── Report Generation ─────────────────────────────────────────
export const generateReportSummary = (analysis_data, patient_name = 'Patient') =>
  post('/report/generate-summary', { analysis_data, patient_name })

// ── Nutrition ─────────────────────────────────────────────────
export const getNutritionPlan = (condition, age = 30, diet_type = 'Vegetarian', custom_preference = '') =>
  post('/nutrition/plan', { condition, age, diet_type, custom_preference })

export const getMealPlan = (condition) =>
  post('/nutrition/meal-plan', { condition })

// ── Vaccination ───────────────────────────────────────────────
export const getVaccineSchedule = (age, gender = 'all', location = 'India') =>
  post('/vaccines/schedule', { age, gender, location })

// ── Family ────────────────────────────────────────────────────
export const getFamilyInsights = (members) =>
  post('/family/insights', { members })

// ── Doctor Finder ─────────────────────────────────────────────
export const findDoctors = (specialty, city = 'Delhi') =>
  get(`/doctors/find?specialty=${encodeURIComponent(specialty)}&city=${encodeURIComponent(city)}`)

// ── Health News ───────────────────────────────────────────────
export const getHealthNews = (conditions = []) =>
  post('/news/personalized', { conditions })

// ── Health Fingerprint ────────────────────────────────────────
export const generateHealthFingerprint = (healthData) =>
  post('/fingerprint/generate', healthData)

// ── Daily Briefing ───────────────────────────────────────────
export const getDailyBriefing = () => get('/briefing')

