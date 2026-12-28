// ── MediScan AI — useT hook ────────────────────────────────────
// Usage in any component:
//   const t = useT()
//   <h1>{t('account_title')}</h1>
import { useLangStore } from '../store/langStore'

export function useT() {
  return useLangStore((state) => state.t)
}
