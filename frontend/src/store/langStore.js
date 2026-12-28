// ── MediScan AI — Language Store ──────────────────────────────
// Persists chosen language to localStorage so it survives page refresh
import { create } from 'zustand'
import { getTranslation } from '../lib/i18n'

const STORAGE_KEY = 'mediscan_lang'

const getInitialLang = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

export const useLangStore = create((set, get) => ({
  lang: getInitialLang(),

  setLang: (code) => {
    const valid = code === 'hi' ? 'hi' : 'en'
    try {
      localStorage.setItem(STORAGE_KEY, valid)
    } catch { }
    set({ lang: valid })
  },

  // t('key') → translated string for current language
  t: (key) => getTranslation(get().lang, key),
}))
