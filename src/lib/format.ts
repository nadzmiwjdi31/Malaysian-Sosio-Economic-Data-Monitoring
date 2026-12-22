import type { Series } from './types'
export function fmt(v: number | undefined, unit = '', dp?: number): string {
  if (v === undefined || Number.isNaN(v)) return '—'
  const eff = /million/i.test(unit) ? v * 1e6 : v
  const money = /US\$|RM|persons/.test(unit)
  if (money && Math.abs(eff) >= 1e6) {
    const abs = Math.abs(eff)
    const [d, s] = abs >= 1e12 ? [1e12, 'tn'] : abs >= 1e9 ? [1e9, 'bn'] : [1e6, 'mn']
    return `${eff < 0 ? '−' : ''}${(abs / d).toFixed(dp ?? (abs / d >= 100 ? 0 : 1))}${s}`
  }
  const abs = Math.abs(v)
  const d = dp ?? (abs >= 1000 ? 0 : abs >= 100 ? 1 : abs >= 10 ? 1 : 2)
  return v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−')
}
export const unitPrefix = (u: string) => (u.startsWith('US$') ? 'US$' : u.startsWith('RM') ? 'RM ' : '')
export const unitSuffix = (u: string) => (u.startsWith('%') ? '%' : /per month/.test(u) ? '/month' : '')
export function show(s: Series | undefined, v?: number, dp?: number) {
  if (!s || v === undefined) return '—'
  return `${unitPrefix(s.unit)}${fmt(v, s.unit, dp)}${unitSuffix(s.unit)}`
}
export function fmtDate(iso?: string | null) {
  if (!iso) return 'not recorded'
  const d = new Date(iso); return isNaN(+d) ? iso : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** 2026-11 → Nov 2026, 2026-Q3 → Q3 2026, 2026-12-18 → 18 Dec 2026 */
export function fmtPeriod(p: string) {
  const [y, m, d] = String(p).split('-')
  if (!m) return y
  if (m.startsWith('Q')) return `${m} ${y}`
  return `${d ? +d + ' ' : ''}${MON[+m - 1] ?? m} ${y}`
}
