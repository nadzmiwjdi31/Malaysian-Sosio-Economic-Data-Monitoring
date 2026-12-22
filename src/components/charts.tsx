import type { ReactNode } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import type { Series } from '../lib/types'
import { latest, merge, niceTicks, slice } from '../lib/stats'
import { fmt, fmtPeriod, show } from '../lib/format'
import { Awaiting, PALETTE } from './ui'

export interface Line_ { key: string; label: string; series?: Series; color?: string }
export const axis = { stroke: '#c4cad3', tickLine: false, tick: { fill: '#566272', fontSize: 11 } } as const
const box = 'border border-line bg-white px-2.5 py-1.5 text-[12px] shadow-[0_2px_8px_rgba(15,27,45,.12)]'
const Swatch = ({ c }: { c: string }) => <span aria-hidden="true" className="inline-block h-[3px] w-3.5 shrink-0" style={{ background: c }} />
export const Legend_ = ({ items }: { items: { label: string; color: string; value?: ReactNode }[] }) => (
  <ul className="mb-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-ink">{items.map(i => <li key={i.label} className="flex items-center gap-1.5"><Swatch c={i.color} />{i.label}{i.value}</li>)}</ul>
)

function Tip({ active, payload, label, lines }: { active?: boolean; payload?: readonly { dataKey?: unknown; value?: unknown; color?: string }[]; label?: unknown; lines: Line_[] }) {
  if (!active || !payload?.length) return null
  return <div className={box}><div className="num mb-0.5 font-semibold text-navy">{fmtPeriod(String(label))}</div>{payload.map(p => {
    const l = lines.find(x => x.key === p.dataKey)
    return <div key={String(p.dataKey)} className="flex items-center justify-between gap-4"><span className="flex items-center gap-1.5"><Swatch c={p.color ?? '#000'} />{l?.label}</span><b className="num font-semibold">{show(l?.series, Number(p.value))}</b></div>
  })}</div>
}

export function TimeChart({ lines, kind = 'line', stacked, from = 0, height = 250, unit, zero, bare }: { lines: Line_[]; kind?: 'line' | 'bar' | 'area'; stacked?: boolean; from?: number; height?: number; unit?: string; zero?: boolean; bare?: boolean }) {
  // colour is fixed by position in `lines`, so hiding one series never repaints the others
  const live = lines.map((l, i) => ({ ...l, color: l.color ?? PALETTE[i % PALETTE.length] })).filter(l => l.series?.obs.length)
  const rows = merge(Object.fromEntries(live.map(l => [l.key, l.series])), from)
  if (!live.length) return <Awaiting compact what="Series not yet ingested" source={lines.map(l => l.series?.source.name).find(Boolean) ?? 'see Data Sources & Methodology'} />
  if (!rows.length) return <div className="flex items-center justify-center text-[12px] text-muted" style={{ height }}>No data in this window. Choose a longer range.</div>
  const common = { data: rows, margin: { top: 6, right: 10, bottom: 0, left: 0 } }
  const u = unit ?? live[0].series!.unit
  const vals = rows.flatMap(r => { const v = live.map(l => r[l.key]).filter(x => typeof x === 'number'); return stacked ? [v.reduce((a, b) => a + b, 0)] : v })
  if (zero || stacked || kind !== 'line') vals.push(0)
  const hi = Math.max(...vals), ticks = niceTicks(Math.min(...vals), stacked && u.startsWith('%') && hi <= 100.5 ? 100 : hi, height < 120 ? 2 : 4)
  const tick = (v: number) => { for (let d = 0; d < 4; d++) { const t = ticks.map(x => fmt(x, u, d)); if (new Set(t).size === t.length && (d === 3 || ticks.every(x => fmt(x, u, d + 1).replace(/0(?=\D*$)/, '').replace(/\.(?=\D*$)/, '') === fmt(x, u, d)))) return fmt(v, u, d) } return fmt(v, u, 2) }
  const body = <>
    <CartesianGrid stroke="#eceff3" vertical={false} />
    <XAxis dataKey="p" {...axis} minTickGap={36} tickFormatter={fmtPeriod} />
    <YAxis {...axis} axisLine={false} width={50} interval={0} ticks={ticks} domain={[ticks[0], ticks[ticks.length - 1]]} tickFormatter={tick} />
    <Tooltip content={p => <Tip {...(p as object)} lines={live} />} cursor={kind === 'bar' ? { fill: '#eef2f7' } : { stroke: '#8793a3' }} />
    {zero && <ReferenceLine y={0} stroke="#8793a3" />}
    {live.map(l => {
      const sparse = slice(l.series, from).length <= 16
      if (kind === 'bar') return <Bar key={l.key} dataKey={l.key} fill={l.color} maxBarSize={22} stackId={stacked ? 's' : undefined} isAnimationActive={false} />
      if (kind === 'area') return <Area key={l.key} dataKey={l.key} stroke={stacked ? '#fff' : l.color} strokeWidth={stacked ? 1 : 2} fill={l.color} fillOpacity={stacked ? 0.85 : 0.14} stackId={stacked ? 's' : undefined} connectNulls isAnimationActive={false} />
      return <Line key={l.key} type="linear" dataKey={l.key} stroke={l.color} strokeWidth={2} dot={sparse ? ({ cx, cy, index }) => cy == null || cx == null ? <g key={index} /> : <circle key={index} cx={cx} cy={cy} r={2.5} fill={l.color} /> : false} activeDot={{ r: 4 }} connectNulls isAnimationActive={false} />
    })}
  </>
  return <>
    {!bare && live.length > 1 && <Legend_ items={live.map(l => ({ label: l.label, color: l.color }))} />}
    <ResponsiveContainer width="100%" height={height}>
      {kind === 'bar' ? <BarChart {...common}>{body}</BarChart> : kind === 'area' ? <AreaChart {...common}>{body}</AreaChart> : <LineChart {...common}>{body}</LineChart>}
    </ResponsiveContainer>
  </>
}

/** Measures on very different scales: one small chart each instead of one axis that flattens the smaller. */
export function SplitChart({ lines, from, zero, height = 92 }: { lines: Line_[]; from?: number; zero?: boolean; height?: number }) {
  return <div className="space-y-2">{lines.map((l, i) => { const last = latest(l.series); return <div key={l.key}>
    <div className="flex justify-between gap-2 text-[12px]"><span className="flex items-center gap-1.5"><Swatch c={PALETTE[i]} />{l.label}</span>{last && <span className="num font-semibold">{show(l.series, last.v)}</span>}</div>
    <TimeChart bare from={from} height={height} zero={zero && i === 0} lines={[{ ...l, color: PALETTE[i] }]} /></div> })}</div>
}

/** Part-to-whole for up to eight parts; values are listed beside it. */
export function Donut({ parts, height = 210 }: { parts: { name: string; value: number }[]; height?: number }) {
  const total = parts.reduce((a, p) => a + p.value, 0)
  return <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,210px)_1fr]">
    <ResponsiveContainer width="100%" height={height}><PieChart>
      <Pie data={parts} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="96%" isAnimationActive={false} stroke="#fff" strokeWidth={2} startAngle={90} endAngle={-270}>
        {parts.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
      </Pie>
      <Tooltip content={({ active, payload }) => active && payload?.length ? <div className={box}>{String(payload[0].name)} <b className="num">{((100 * Number(payload[0].value)) / total).toFixed(1)}%</b></div> : null} />
    </PieChart></ResponsiveContainer>
    <ul className="text-[12.5px]">{parts.map((p, i) => <li key={p.name} className="flex items-baseline gap-2 border-b border-line-2 py-1"><span aria-hidden="true" className="h-2.5 w-2.5 shrink-0" style={{ background: PALETTE[i % PALETTE.length] }} /><span className="flex-1">{p.name}</span><b className="num font-semibold">{((100 * p.value) / total).toFixed(1)}%</b></li>)}</ul>
  </div>
}

/** Ranked shares: for more categories than colour can tell apart. */
export function ShareBars({ parts }: { parts: { name: string; value: number }[] }) {
  const rows = [...parts].sort((a, b) => b.value - a.value), total = rows.reduce((a, p) => a + p.value, 0), max = rows[0]?.value ?? 1
  return <ul className="space-y-1.5 text-[12.5px]">{rows.map(p => <li key={p.name} className="grid grid-cols-[minmax(0,42%)_1fr_48px] items-center gap-2" title={`${p.name}: RM ${fmt(p.value, 'RM')}`}>
    <span className="leading-tight">{p.name}</span><span className="h-3 bg-accent-soft"><span className="block h-full bg-[#3b6ea5]" style={{ width: `${(100 * p.value) / max}%` }} /></span><b className="num text-right font-semibold">{((100 * p.value) / total).toFixed(1)}%</b></li>)}</ul>
}

export function Scatter_({ pts, xLabel, yLabel, height = 280 }: { pts: { x: number; y: number; p: string }[]; xLabel: string; yLabel: string; height?: number }) {
  return <ResponsiveContainer width="100%" height={height}><ScatterChart margin={{ top: 6, right: 10, bottom: 16, left: 6 }}>
    <CartesianGrid stroke="#eceff3" />
    <XAxis type="number" dataKey="x" {...axis} domain={['auto', 'auto']} label={{ value: xLabel, position: 'insideBottom', offset: -10, fontSize: 11, fill: '#566272' }} />
    <YAxis type="number" dataKey="y" {...axis} domain={['auto', 'auto']} width={50} label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#566272', style: { textAnchor: 'middle' } }} />
    <ZAxis range={[60, 60]} />
    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => { const d = payload?.[0]?.payload as { x: number; y: number; p: string } | undefined; return active && d ? <div className={box}><div className="num font-semibold text-navy">{d.p}</div>{xLabel}: <b className="num">{fmt(d.x)}</b><br />{yLabel}: <b className="num">{fmt(d.y)}</b></div> : null }} />
    <Scatter data={pts} fill="#3b6ea5" stroke="#fff" isAnimationActive={false} />
  </ScatterChart></ResponsiveContainer>
}

export function Spark({ s, height = 30 }: { s?: Series; height?: number }) {
  const rows = (s?.obs ?? []).slice(-20)
  if (rows.length < 2) return <div style={{ height }} />
  return <div aria-hidden="true"><ResponsiveContainer width="100%" height={height}><LineChart data={rows} margin={{ top: 3, bottom: 3, left: 1, right: 4 }}>
    <YAxis hide domain={['dataMin', 'dataMax']} />
    <Line type="linear" dataKey="v" stroke="#3b6ea5" strokeWidth={1.5} isAnimationActive={false} dot={p => p.index === rows.length - 1 ? <circle key="e" cx={p.cx} cy={p.cy} r={2.5} fill="#3b6ea5" /> : <g key={p.index} />} />
  </LineChart></ResponsiveContainer></div>
}
