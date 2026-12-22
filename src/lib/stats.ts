import type { Obs, Series } from './types'

export const latest = (s?: Series) => (s && s.obs.length ? s.obs[s.obs.length - 1] : undefined)
export const previous = (s?: Series) => (s && s.obs.length > 1 ? s.obs[s.obs.length - 2] : undefined)
export const at = (s: Series | undefined, p: string) => s?.obs.find(o => o.p === p)

export interface Change { kind: 'pp' | 'pct'; value: number }
/** Rate-like units (%, index, ratio) change in points; level-like units in percent. */
export function isRate(s: Series) { return /%|index|ratio|years/i.test(s.unit) }
export function change(s?: Series): Change | undefined {
  const a = latest(s), b = previous(s)
  if (!s || !a || !b) return undefined
  if (isRate(s)) return { kind: 'pp', value: a.v - b.v }
  if (b.v === 0) return undefined
  return { kind: 'pct', value: ((a.v - b.v) / Math.abs(b.v)) * 100 }
}

/** Derived series (clearly labelled by the caller) – e.g. trade balance = exports - imports. */
export function derive(id: string, title: string, unit: string, a: Series | undefined, b: Series | undefined, fn: (x: number, y: number) => number, measure: string): Series | undefined {
  if (!a || !b) return undefined
  const m = new Map(b.obs.map(o => [o.p, o.v]))
  const obs: Obs[] = a.obs.filter(o => m.has(o.p)).map(o => ({ p: o.p, v: fn(o.v, m.get(o.p)!) }))
  if (!obs.length) return undefined
  return { ...a, id, title, unit, measure, changeBasis: 'Derived', notes: `Derived in-browser from ${a.id} and ${b.id}; not a published figure.`, obs }
}

export function growthOf(s?: Series): Series | undefined {
  if (!s) return undefined
  const obs: Obs[] = []
  for (let i = 1; i < s.obs.length; i++) {
    const a = s.obs[i - 1], b = s.obs[i]
    if (+b.p - +a.p === 1 && a.v !== 0) obs.push({ p: b.p, v: ((b.v - a.v) / Math.abs(a.v)) * 100 })
  }
  return obs.length ? { ...s, id: s.id + '.growth', title: s.title + ' — annual growth', unit: '% (annual)', changeBasis: 'Annual % change (derived)', obs, notes: 'Derived from consecutive annual levels.' } : undefined
}

export function pearson(xs: number[], ys: number[]) {
  const n = xs.length; if (n < 4) return undefined
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2 })
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : undefined
}

export function slice(s: Series | undefined, from: number): Obs[] { return s ? s.obs.filter(o => +o.p.slice(0, 4) >= from) : [] }
/** Merge several series on period into chart rows. */
export function merge(map: Record<string, Series | undefined>, from = 0): Record<string, number | string>[] {
  const rows = new Map<string, Record<string, number | string>>()
  for (const [k, s] of Object.entries(map)) for (const o of s?.obs ?? []) {
    if (+o.p.slice(0, 4) < from) continue
    const r = rows.get(o.p) ?? { p: o.p }; r[k] = o.v; rows.set(o.p, r)
  }
  return [...rows.values()].sort((a, b) => String(a.p).localeCompare(String(b.p)))
}

/** Round axis ticks covering [lo, hi], with the decimals (or scaled decimals) the step needs. */
export function niceTicks(lo: number, hi: number, n = 4): number[] {
  if (lo === hi) { const d = Math.abs(lo) * 0.1 || 1; lo -= d; hi += d }
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(k => k * mag >= raw * 0.95)! * mag
  const a = Math.floor(lo / step + 1e-9), b = Math.ceil(hi / step - 1e-9)
  return Array.from({ length: b - a + 1 }, (_, i) => +((a + i) * step).toPrecision(12))
}

const prevYear = (p: string) => `${+p.slice(0, 4) - 1}${p.slice(4)}`
/** Year-on-year % change for annual/quarterly/monthly series (same period one year earlier). */
export function yoyOf(s?: Series): Series | undefined {
  if (!s) return undefined
  const m = new Map(s.obs.map(o => [o.p, o.v]))
  const obs: Obs[] = s.obs.flatMap(o => { const b = m.get(prevYear(o.p)); return b ? [{ p: o.p, v: ((o.v - b) / Math.abs(b)) * 100 }] : [] })
  return obs.length ? { ...s, id: s.id + '.yoy', title: s.title + ' — y/y growth', unit: '% (y/y)', changeBasis: 'Year-on-year % change (derived)', notes: 'Derived in-browser from published levels.', obs } : undefined
}
/** Calendar-year average of a monthly series; only years with all 12 months. */
export function annualAvg(s?: Series): Series | undefined {
  if (!s) return undefined
  const by = new Map<string, number[]>()
  for (const o of s.obs) { const y = o.p.slice(0, 4); by.set(y, [...(by.get(y) ?? []), o.v]) }
  const obs: Obs[] = [...by].filter(([, v]) => v.length === 12).map(([p, v]) => ({ p, v: v.reduce((a, b) => a + b, 0) / 12 }))
  return obs.length ? { ...s, id: s.id + '.annualavg', title: s.title + ' — calendar-year average', frequency: 'annual', changeBasis: 'Annual average (derived)', notes: 'Derived: mean of 12 monthly values.', obs } : undefined
}
/** Ratio of two series on matching periods, ×scale (e.g. deflating nominal by a price index). */
export const ratio = (id: string, title: string, unit: string, a?: Series, b?: Series, scale = 1, measure = 'Derived') =>
  derive(id, title, unit, a, b, (x, y) => (x / y) * scale, measure)
