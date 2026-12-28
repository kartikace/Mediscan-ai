/**
 * MediScan AI — Input Validation & Sanitization Utilities
 * ─────────────────────────────────────────────────────────
 * Frontend-side validation layer. Use these before any API call
 * or before rendering user-supplied content in the DOM.
 *
 * NO backend dependency — pure JS, zero external libs needed.
 */

// ── 1. HTML / XSS Sanitizer ──────────────────────────────────────────────────
/**
 * Strips all HTML tags from a string.
 * Use this before rendering ANY user input as text.
 *
 * Example: sanitizeText('<script>alert(1)</script>') → 'alert(1)'
 */
export function sanitizeText(input) {
  if (typeof input !== 'string') return ''
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim()
}

/**
 * Strip all HTML tags entirely (for plain-text contexts).
 */
export function stripHtml(input) {
  if (typeof input !== 'string') return ''
  return input.replace(/<[^>]*>/g, '').trim()
}

// ── 2. Field Validators ───────────────────────────────────────────────────────

/** Validates an email address */
export function validateEmail(email) {
  const re = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/
  if (!email || typeof email !== 'string') return { valid: false, error: 'Email is required' }
  if (email.length > 254) return { valid: false, error: 'Email is too long' }
  if (!re.test(email.trim())) return { valid: false, error: 'Please enter a valid email address' }
  return { valid: true }
}

/** Validates a password — min 8 chars, at least 1 number, 1 uppercase */
export function validatePassword(password) {
  if (!password) return { valid: false, error: 'Password is required' }
  if (password.length < 8) return { valid: false, error: 'Password must be at least 8 characters' }
  if (password.length > 128) return { valid: false, error: 'Password is too long' }
  if (!/[A-Z]/.test(password)) return { valid: false, error: 'Password must contain at least one uppercase letter' }
  if (!/[0-9]/.test(password)) return { valid: false, error: 'Password must contain at least one number' }
  return { valid: true }
}

/** Password strength meter — returns 0 (weak) to 4 (very strong) */
export function passwordStrength(password) {
  let score = 0
  if (!password) return score
  if (password.length >= 8)  score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  return Math.min(score, 4)
}

/** Validates a person's name */
export function validateName(name) {
  if (!name || typeof name !== 'string') return { valid: false, error: 'Name is required' }
  const trimmed = name.trim()
  if (trimmed.length < 2) return { valid: false, error: 'Name must be at least 2 characters' }
  if (trimmed.length > 100) return { valid: false, error: 'Name is too long' }
  // Allow letters, spaces, hyphens, apostrophes (supports Indian names)
  if (!/^[\p{L}\s'\-\.]+$/u.test(trimmed)) return { valid: false, error: 'Name contains invalid characters' }
  return { valid: true }
}

/** Validates a symptom / free-text health description */
export function validateSymptomText(text) {
  if (!text || typeof text !== 'string') return { valid: false, error: 'Please describe your symptoms' }
  const trimmed = text.trim()
  if (trimmed.length < 5) return { valid: false, error: 'Please provide more detail (min 5 characters)' }
  if (trimmed.length > 2000) return { valid: false, error: 'Description is too long (max 2000 characters)' }
  return { valid: true }
}

// ── 3. File Upload Validators ─────────────────────────────────────────────────

const ALLOWED_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  pdf:   ['application/pdf'],
  report: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

/**
 * Validates a file for medical report upload.
 * @param {File} file - The File object from an <input type="file">
 * @param {'image'|'pdf'|'report'} type - Which allowlist to check against
 */
export function validateFileUpload(file, type = 'report') {
  if (!file) return { valid: false, error: 'No file selected' }

  // Check MIME type
  const allowed = ALLOWED_TYPES[type] || ALLOWED_TYPES.report
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${type === 'image' ? 'JPG, PNG, WebP' : 'JPG, PNG, WebP, PDF'}`,
    }
  }

  // Check file size (5 MB max)
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File is too large. Maximum size is 5 MB (your file: ${(file.size / 1024 / 1024).toFixed(1)} MB)`,
    }
  }

  // Magic-byte check for PDFs (first 4 bytes should be %PDF)
  // This is async — call validateFileMagicBytes() separately for full check
  return { valid: true }
}

/**
 * Async magic-byte validation — reads the first 4 bytes of the file
 * to confirm it really is what its MIME type claims.
 * @param {File} file
 * @returns {Promise<{valid: boolean, error?: string}>}
 */
export async function validateFileMagicBytes(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onloadend = (e) => {
      const arr = new Uint8Array(e.target.result)
      const header = Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('')

      // PDF: starts with 25504446 (%PDF)
      if (file.type === 'application/pdf') {
        if (!header.startsWith('25504446')) {
          return resolve({ valid: false, error: 'File does not appear to be a valid PDF' })
        }
      }

      // JPEG: starts with ffd8ff
      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        if (!header.startsWith('ffd8ff')) {
          return resolve({ valid: false, error: 'File does not appear to be a valid JPEG image' })
        }
      }

      // PNG: starts with 89504e47
      if (file.type === 'image/png') {
        if (!header.startsWith('89504e47')) {
          return resolve({ valid: false, error: 'File does not appear to be a valid PNG image' })
        }
      }

      resolve({ valid: true })
    }
    reader.onerror = () => resolve({ valid: false, error: 'Could not read file' })
    reader.readAsArrayBuffer(file.slice(0, 4))
  })
}

// ── 4. Rate Limiter (Client-side) ─────────────────────────────────────────────
/**
 * Simple in-memory rate limiter.
 * Prevents rapid-fire form submissions (brute force / accidental spam).
 *
 * Usage:
 *   const limiter = createRateLimiter({ maxAttempts: 5, windowMs: 60000 })
 *   if (!limiter.allow()) toast.error('Too many attempts, wait 1 minute')
 */
export function createRateLimiter({ maxAttempts = 5, windowMs = 60_000 } = {}) {
  const attempts = []
  return {
    allow() {
      const now = Date.now()
      // Remove old attempts outside the window
      while (attempts.length && attempts[0] < now - windowMs) attempts.shift()
      if (attempts.length >= maxAttempts) return false
      attempts.push(now)
      return true
    },
    reset() {
      attempts.length = 0
    },
    remaining() {
      const now = Date.now()
      while (attempts.length && attempts[0] < now - windowMs) attempts.shift()
      return Math.max(0, maxAttempts - attempts.length)
    },
    nextAllowedIn() {
      if (!attempts.length) return 0
      return Math.max(0, attempts[0] + windowMs - Date.now())
    },
  }
}

// ── 5. Content-Length Guard ───────────────────────────────────────────────────
/**
 * Checks if a request body JSON would exceed a safe size limit.
 * Use before fetch() calls to prevent large-payload attacks.
 */
export function guardPayloadSize(obj, maxBytes = 50_000) {
  try {
    const size = new TextEncoder().encode(JSON.stringify(obj)).length
    if (size > maxBytes) {
      return { safe: false, error: `Request payload too large (${(size / 1024).toFixed(1)} KB)` }
    }
    return { safe: true, size }
  } catch {
    return { safe: false, error: 'Could not serialize payload' }
  }
}

// ── 6. URL Validator ──────────────────────────────────────────────────────────
/** Validates an external URL — blocks javascript: and data: scheme attacks */
export function validateUrl(url) {
  if (!url) return { valid: false, error: 'URL is required' }
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'Only http:// and https:// URLs are allowed' }
    }
    return { valid: true, url: parsed.href }
  } catch {
    return { valid: false, error: 'Invalid URL format' }
  }
}
