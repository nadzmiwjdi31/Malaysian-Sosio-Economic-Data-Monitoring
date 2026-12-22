import { useRef, useState, type ReactNode } from 'react'
import type { Series, Status } from '../lib/types'
import { fmtDate, fmtPeriod } from '../lib/format'
import { downloadCsv, downloadPng } from '../lib/export'
import { Icon } from './icons'

/** Fixed order, checked for colour-blind separation between neighbours. Never cycle past the eighth. */
export const PALETTE = ['#3b6ea5', '#d9772b', '#1a9c86', '#c99a1e', '#b8568f', '#4f9a3f', '#6f5bb5', '#c9493f']

type Kind = Status | 'derived' | 'awaiting'
const STATUS_STYLE: Record<Kind, string> = {
  actual: 'bg-emerald-50 text-emerald-900', estimate: 'bg-amber-50 text-amber-900', projected: 'bg-violet-50 text-violet-900',
  derived: 'bg-slate-100 text-slate-700', awaiting: 'bg-stone-100 text-stone-700',
}
export function Badge({ kind, children }: { kind: Kind; children?: ReactNode }) {
  return <span className={`inline-block px-1.5 text-[11px] font-medium leading-[18px] ${STATUS_STYLE[kind]}`}>{children ?? kind[0].toUpperCase() + kind.slice(1)}</span>
}
/** Series computed in the browser are "derived", whatever the status of the figures they came from. */
export const kindOf = (s: Series): Kind => (/derived/i.test(s.changeBasis + s.measure) ? 'derived' : s.obs[s.obs.length - 1]?.s ?? s.status)

export function Awaiting({ what, source, how, compact }: { what: string; source: string; how?: string; compact?: boolean }) {
  return (
    <div className={`self-start border border-line bg-paper text-[12px] text-muted ${compact ? 'p-2.5' : 'p-3'}`}>
      <Badge kind="awaiting">Awaiting integration</Badge>
      <div className="mt-1 max-w-[75ch] font-medium text-ink">{what}</div>
      <div className="mt-0.5">Intended source: {source}</div>
      {how && <div className="mt-0.5 max-w-[75ch]">{how}</div>}
    </div>
  )
}

/** Last month a period covers, so 2026-Q3 sorts before 2026-11. */
const endOf = (p: string) => (p.includes('Q') ? `${p.slice(0, 4)}-${String(+p.slice(-1) * 3).padStart(2, '0')}` : p.length === 4 ? `${p}-12` : p)
const newest = (xs: (string | null | undefined)[]) => xs.filter(Boolean).sort().pop()
export function SourceLine({ series }: { series: (Series | undefined)[] }) {
  const list = series.filter(Boolean) as Series[]
  if (!list.length) return null
  const groups = [...new Set(list.map(s => s.source.name))].map(n => list.filter(s => s.source.name === n))
  return (
    <div className="border-t border-line-2 pt-2 text-[11px] leading-relaxed text-muted">
      {groups.map(g => {
        const links = [...new Map(g.map(s => [s.source.dataset ?? s.source.name, s.source.url])).entries()]
        const updated = newest(g.map(s => s.sourceUpdated)), period = g.map(s => s.obs[s.obs.length - 1]?.p).filter(Boolean).sort((a, b) => endOf(a).localeCompare(endOf(b))).pop()
        return (
          <div key={g[0].source.name}>
            Source: {links.length === 1 ? <a className="link" href={links[0][1]} target="_blank" rel="noreferrer">{g[0].source.name}</a> : <>{g[0].source.name} ({links.slice(0, 5).map(([d, u], i) => <span key={d}>{i > 0 && ', '}<a className="link" href={u} target="_blank" rel="noreferrer">{d}</a></span>)}{links.length > 5 && `, +${links.length - 5} more`})</>}
            {'. '}Latest period {period ? fmtPeriod(period) : '—'}. {updated ? `Updated by source ${fmtDate(updated)}, retrieved` : 'Source gives no update date; retrieved'} {fmtDate(newest(g.map(s => s.retrievedAt)))}.{' '}
            <span className="inline-flex gap-1">{[...new Set(g.map(kindOf))].map(k => <Badge key={k} kind={k} />)}</span>
          </div>
        )
      })}
      <details className="group"><summary className="w-fit cursor-pointer text-accent">Definitions</summary>
        <ul className="mt-1 max-h-40 space-y-0.5 overflow-auto">{list.map(s => <li key={s.id}><span className="text-ink">{s.title}</span>: {s.measure}; {s.changeBasis}</li>)}</ul></details>
    </div>
  )
}

const RANGES: [string, number][] = [['5Y', 5], ['10Y', 10], ['20Y', 20], ['30Y', 30], ['All', 0]]
/** `timeframe` shows the range control; a number sets the years shown at first. */
export function Panel({ title, subtitle, series, children, timeframe, className = '', right, note, noPng }: {
  title: string; subtitle?: string; series?: (Series | undefined)[]; className?: string; right?: ReactNode; note?: ReactNode; timeframe?: boolean | 5 | 10 | 20 | 30; noPng?: boolean
  children: ReactNode | ((from: number) => ReactNode)
}) {
  const [r, setR] = useState(typeof timeframe === 'number' ? timeframe : 0)
  const ref = useRef<HTMLDivElement>(null)
  const list = (series ?? []).filter(Boolean) as Series[]
  const from = r ? new Date().getFullYear() - r : 0
  const file = title.replace(/\W+/g, '_').toLowerCase()
  return (
    <section className={`flex flex-col border border-line bg-card p-3.5 ${className}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold leading-snug text-navy">{title}</h3>
          {subtitle && <p className="max-w-[80ch] text-[12px] leading-snug text-muted">{subtitle}</p>}
        </div>
        {list.length > 0 && <div className="-mr-1.5 -mt-1 flex shrink-0">
          <button className="icon-btn" title="Download data (CSV)" aria-label={`Download data for ${title} as CSV`} onClick={() => downloadCsv(file, list)}><Icon name="table" /></button>
          {!noPng && <button className="icon-btn" title="Download chart (PNG)" aria-label={`Download ${title} as PNG`} onClick={() => downloadPng(ref.current, file)}><Icon name="image" /></button>}
        </div>}
      </header>
      {(right || timeframe) && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted">
        {right}
        {timeframe && <div role="group" aria-label="Time range" className="ml-auto flex">{RANGES.map(([l, y]) => (
          <button key={l} aria-pressed={r === y} onClick={() => setR(y)} className={`num -ml-px border px-2 text-[11px] leading-[20px] pointer-coarse:leading-[32px] ${r === y ? 'relative border-navy bg-navy text-white' : 'border-line hover:bg-accent-soft'}`}>{l}</button>))}</div>}
      </div>}
      <div ref={ref} className="mt-2.5">{typeof children === 'function' ? children(from) : children}</div>
      <div className="mt-auto space-y-2 pt-2.5 empty:hidden">
        {note && <div className="max-w-[85ch] text-[12px] text-muted">{note}</div>}
        {list.length > 0 && <SourceLine series={list} />}
      </div>
    </section>
  )
}

export function Page({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1560px] px-3 pb-8 pt-5 sm:px-5">
      <div className="mb-4">
        <h1 className="serif text-[27px] font-semibold leading-tight tracking-[-0.01em] text-navy">{title}</h1>
        {kicker && <p className="mt-0.5 text-[13px] text-muted">{kicker}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  )
}
export const Grid = ({ cols = 2, children }: { cols?: 1 | 2 | 3 | 4; children: ReactNode }) => (
  <div className={`grid grid-cols-1 gap-4 *:min-w-0 ${cols === 1 ? '' : cols === 2 ? 'xl:grid-cols-2' : cols === 3 ? 'lg:grid-cols-2 2xl:grid-cols-3' : 'md:grid-cols-2 xl:grid-cols-4'}`}>{children}</div>
)
export function Callout({ title, children, tone = 'info' }: { title: string; children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={`border px-3.5 py-2.5 text-[12.5px] ${tone === 'warn' ? 'border-[#e6d3ab] bg-warn-soft' : 'border-[#cbdaea] bg-accent-soft'}`}>
      <div className="font-semibold text-navy">{title}</div><div className="max-w-[110ch] text-ink">{children}</div>
    </div>
  )
}
/** Label and text side by side, stacked on phones. */
export const Row = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="grid gap-x-3 border-t border-line py-1.5 sm:grid-cols-[150px_1fr]"><div className="font-medium text-muted">{k}</div><div className="max-w-[80ch]">{children}</div></div>
)
export function Select<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; label?: string }) {
  return (
    <label className="inline-flex max-w-full items-center gap-1.5 text-[12px] text-muted">{label}
      <select aria-label={label ?? 'Select'} className="ctl min-w-0 text-ink" value={value} onChange={e => onChange((typeof value === 'number' ? Number(e.target.value) : e.target.value) as T)}>
        {options.map(o => <option key={String(o.v)} value={o.v}>{o.l}</option>)}
      </select>
    </label>
  )
}
export function FilterChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: T[] }) {
  return <div className="flex flex-wrap gap-1" role="group">{options.map(o => (
    <button key={o} aria-pressed={o === value} onClick={() => onChange(o)} className={o === value ? 'ctl !border-navy !bg-navy !text-white' : 'ctl'}>{o}</button>))}</div>
}
