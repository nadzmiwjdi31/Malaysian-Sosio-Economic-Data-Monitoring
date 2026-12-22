import { useRef, useState, type ReactNode } from 'react'
import type { Series, Status } from '../lib/types'
import { fmtDate } from '../lib/format'
import { downloadCsv, downloadPng } from '../lib/export'

export const PALETTE = ['#3b6ea5', '#c07a2c', '#4c8f6b', '#8a5a9b', '#b5524a', '#2f9aa0', '#9a8c3a', '#6b7a8f', '#1b2430']

const STATUS_STYLE: Record<Status | 'derived' | 'awaiting', string> = {
  actual: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  estimate: 'bg-amber-50 text-amber-800 border-amber-200',
  projected: 'bg-violet-50 text-violet-800 border-violet-200',
  derived: 'bg-slate-100 text-slate-700 border-slate-300',
  awaiting: 'bg-stone-100 text-stone-600 border-stone-300',
}
export function Badge({ kind, children }: { kind: keyof typeof STATUS_STYLE; children?: ReactNode }) {
  return <span className={`inline-block border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide ${STATUS_STYLE[kind]}`}>{children ?? kind}</span>
}

export function Awaiting({ what, source, how, compact }: { what: string; source: string; how?: string; compact?: boolean }) {
  return (
    <div className={`border border-dashed border-stone-400 bg-stone-50 ${compact ? 'p-2' : 'p-4'} text-muted`}>
      <div className="mb-1"><Badge kind="awaiting">Awaiting integration</Badge></div>
      <div className="text-ink font-medium">{what}</div>
      <div className="text-[12px]">Intended source: {source}</div>
      {how && <div className="text-[12px]">{how}</div>}
      <div className="mt-1 text-[11px] italic">No figures are shown because none have been ingested. Nothing here is estimated or simulated.</div>
    </div>
  )
}

export function SourceLine({ series }: { series: (Series | undefined)[] }) {
  const list = series.filter(Boolean) as Series[]
  if (!list.length) return null
  const srcs = [...new Map(list.map(s => [s.source.name + s.source.url, s])).values()].slice(0, 4)
  return (
    <div className="mt-2 border-t border-line pt-1.5 text-[11px] text-muted leading-snug">
      {srcs.map(s => {
        const last = s.obs[s.obs.length - 1]
        return (
          <div key={s.id}>
            Source: <a className="text-accent underline" href={s.source.url} target="_blank" rel="noreferrer">{s.source.name}{s.source.dataset ? ` (${s.source.dataset})` : ''}</a>
            {' · '}latest period {last?.p ?? '—'} · source updated {fmtDate(s.sourceUpdated)} · retrieved {fmtDate(s.retrievedAt)} · {s.measure}; {s.changeBasis}
            {' · '}<Badge kind={(last?.s ?? s.status)} />
          </div>
        )
      })}
    </div>
  )
}

const RANGES: [string, number][] = [['All', 0], ['30y', 30], ['20y', 20], ['10y', 10], ['5y', 5]]
export function Panel({ title, subtitle, series, children, timeframe, className = '', right, note }: {
  title: string; subtitle?: string; series?: (Series | undefined)[]; className?: string; right?: ReactNode; note?: ReactNode; timeframe?: boolean
  children: ReactNode | ((from: number) => ReactNode)
}) {
  const [r, setR] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const list = (series ?? []).filter(Boolean) as Series[]
  const from = r ? new Date().getFullYear() - r : 0
  return (
    <section className={`border border-line bg-card p-3 ${className}`}>
      <header className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[13px] font-semibold text-navy">{title}</h3>
          {subtitle && <p className="text-[11.5px] text-muted">{subtitle}</p>}
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1 text-[11px]">
          {right}
          {timeframe && RANGES.map(([l, y]) => (
            <button key={l} onClick={() => setR(y)} className={`border px-1.5 py-px ${r === y ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:border-accent'}`}>{l}</button>
          ))}
          {list.length > 0 && <>
            <button title="Download data as CSV" className="border border-line px-1.5 py-px text-muted hover:border-accent" onClick={() => downloadCsv(title.replace(/\W+/g, '_').toLowerCase(), list)}>CSV</button>
            <button title="Download chart as PNG" className="border border-line px-1.5 py-px text-muted hover:border-accent" onClick={() => downloadPng(ref.current, title.replace(/\W+/g, '_').toLowerCase())}>PNG</button>
          </>}
        </div>
      </header>
      <div ref={ref}>{typeof children === 'function' ? children(from) : children}</div>
      {note && <div className="mt-1 text-[11.5px] text-muted">{note}</div>}
      <SourceLine series={list} />
    </section>
  )
}

export function Page({ title, kicker, children }: { title: string; kicker?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1500px] p-4">
      <div className="mb-3 border-b border-navy pb-2">
        {kicker && <div className="text-[10.5px] font-semibold uppercase tracking-widest text-accent">{kicker}</div>}
        <h1 className="serif text-[22px] font-semibold text-navy">{title}</h1>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  )
}
export const Grid = ({ cols = 2, children }: { cols?: 1 | 2 | 3 | 4; children: ReactNode }) => (
  <div className={`grid grid-cols-1 gap-3 *:min-w-0 ${cols === 1 ? '' : cols === 2 ? 'lg:grid-cols-2' : cols === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2 xl:grid-cols-4'}`}>{children}</div>
)
export function Callout({ title, children, tone = 'info' }: { title: string; children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={`border-l-4 p-3 text-[12.5px] ${tone === 'warn' ? 'border-warn bg-amber-50' : 'border-accent bg-accent-soft'}`}>
      <div className="mb-0.5 font-semibold text-navy">{title}</div><div className="text-ink">{children}</div>
    </div>
  )
}
export function Select<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; label?: string }) {
  return (
    <label className="inline-flex max-w-full items-center gap-1 text-[11.5px] text-muted">{label}
      <select className="min-w-0 border border-line bg-white px-1 py-0.5 text-ink" value={value} onChange={e => onChange((typeof value === 'number' ? Number(e.target.value) : e.target.value) as T)}>
        {options.map(o => <option key={String(o.v)} value={o.v}>{o.l}</option>)}
      </select>
    </label>
  )
}
export function FilterChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: T[] }) {
  return <div className="flex flex-wrap gap-1">{options.map(o => (
    <button key={o} onClick={() => onChange(o)} className={`border px-2 py-0.5 text-[11.5px] ${o === value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-muted hover:border-accent'}`}>{o}</button>))}</div>
}
