import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import type { Series } from '../lib/types'
import { merge } from '../lib/stats'
import { fmt } from '../lib/format'
import { Awaiting, PALETTE } from './ui'

export interface Line_ { key: string; label: string; series?: Series; color?: string }
const axis = { stroke: '#c4cad3', tickLine: false, tick: { fill: '#5c6877', fontSize: 11 } } as const
const tip = { contentStyle: { fontSize: 12, border: '1px solid #d9dde3', borderRadius: 0, boxShadow: 'none' }, formatter: (v: unknown) => fmt(Number(v)) }

export function TimeChart({ lines, kind = 'line', stacked, from = 0, height = 240, unit, zero }: { lines: Line_[]; kind?: 'line' | 'bar' | 'area'; stacked?: boolean; from?: number; height?: number; unit?: string; zero?: boolean }) {
  const live = lines.filter(l => l.series?.obs.length)
  const rows = merge(Object.fromEntries(live.map(l => [l.key, l.series])), from)
  if (!live.length) return <Awaiting compact what="Series not yet ingested" source={lines.map(l => l.series?.source.name).find(Boolean) ?? 'see Data Sources & Methodology'} />
  if (!rows.length) return <div className="flex h-24 items-center justify-center text-[12px] text-muted">No data in selected window.</div>
  const common = { data: rows, margin: { top: 6, right: 8, bottom: 0, left: 0 } }
  const body = <>
    <CartesianGrid stroke="#eceff3" vertical={false} />
    <XAxis dataKey="p" {...axis} minTickGap={24} />
    <YAxis {...axis} width={58} tickFormatter={(v: number) => fmt(v, unit ?? '', 1)} />
    <Tooltip {...tip} />
    {live.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
    {zero && <ReferenceLine y={0} stroke="#8793a3" />}
    {live.map((l, i) => {
      const c = l.color ?? PALETTE[i % PALETTE.length]
      if (kind === 'bar') return <Bar key={l.key} dataKey={l.key} name={l.label} fill={c} stackId={stacked ? 's' : undefined} isAnimationActive={false} />
      if (kind === 'area') return <Area key={l.key} dataKey={l.key} name={l.label} stroke={c} fill={c} fillOpacity={0.55} stackId={stacked ? 's' : undefined} connectNulls isAnimationActive={false} />
      return <Line key={l.key} dataKey={l.key} name={l.label} stroke={c} strokeWidth={1.8} dot={rows.length < 30} connectNulls isAnimationActive={false} />
    })}
  </>
  return <ResponsiveContainer width="100%" height={height}>
    {kind === 'bar' ? <BarChart {...common}>{body}</BarChart> : kind === 'area' ? <AreaChart {...common}>{body}</AreaChart> : <LineChart {...common}>{body}</LineChart>}
  </ResponsiveContainer>
}

export function Donut({ parts, height = 220 }: { parts: { name: string; value: number }[]; height?: number }) {
  return <ResponsiveContainer width="100%" height={height}><PieChart>
    <Pie data={parts} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" isAnimationActive={false} stroke="#fff">
      {parts.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
    </Pie>
    <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 11 }} />
  </PieChart></ResponsiveContainer>
}

export function Scatter_({ pts, xLabel, yLabel, height = 260 }: { pts: { x: number; y: number; p: string }[]; xLabel: string; yLabel: string; height?: number }) {
  return <ResponsiveContainer width="100%" height={height}><ScatterChart margin={{ top: 6, right: 8, bottom: 14, left: 0 }}>
    <CartesianGrid stroke="#eceff3" />
    <XAxis type="number" dataKey="x" name={xLabel} {...axis} label={{ value: xLabel, position: 'insideBottom', offset: -8, fontSize: 11, fill: '#5c6877' }} />
    <YAxis type="number" dataKey="y" name={yLabel} {...axis} width={46} label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#5c6877' }} />
    <ZAxis range={[40, 40]} />
    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={tip.contentStyle} formatter={(v: unknown) => fmt(Number(v))} labelFormatter={() => ''} />
    <Scatter data={pts} fill="#3b6ea5" fillOpacity={0.7} isAnimationActive={false} />
  </ScatterChart></ResponsiveContainer>
}

export function Spark({ s, color }: { s?: Series; color: string }) {
  const rows = (s?.obs ?? []).slice(-20)
  if (rows.length < 2) return <div className="h-8" />
  return <ResponsiveContainer width="100%" height={32}><LineChart data={rows} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
    <Line dataKey="v" stroke={color} strokeWidth={1.4} dot={false} isAnimationActive={false} />
  </LineChart></ResponsiveContainer>
}
