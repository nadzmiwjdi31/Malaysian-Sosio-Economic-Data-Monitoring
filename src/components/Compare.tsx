import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { Panel, Select, Awaiting } from './ui'
import { TimeChart } from './charts'
import { latest } from '../lib/stats'
import type { Series } from '../lib/types'

const NAMES: Record<string, string> = { MYS: 'Malaysia', SGP: 'Singapore', IDN: 'Indonesia', THA: 'Thailand', VNM: 'Vietnam', PHL: 'Philippines', CHN: 'China', KOR: 'South Korea', IND: 'India' }
const GROUPS: Record<string, string[]> = { 'ASEAN peers': ['MYS', 'SGP', 'IDN', 'THA', 'VNM', 'PHL'], 'Emerging Asia': ['MYS', 'CHN', 'IND', 'KOR', 'VNM', 'IDN'], 'All nine': Object.keys(NAMES), 'Malaysia only': ['MYS'] }

export function ComparePanel({ defaultCode = 'NY.GDP.MKTP.KD.ZG', title = 'Compare Malaysia with ASEAN and emerging economies' }: { defaultCode?: string; title?: string }) {
  const { all } = useData()
  const options = useMemo(() => [...new Map(all.filter(s => s.compare && s.country === 'MYS').map(s => [s.code!, s])).values()], [all])
  const [code, setCode] = useState(defaultCode); const [group, setGroup] = useState('ASEAN peers')
  const [mode, setMode] = useState<'time' | 'year'>('time'); const [year, setYear] = useState(2019); const [year2, setYear2] = useState(2022)
  if (!options.length) return <Panel title={title}><Awaiting what="Cross-country comparison" source="World Bank WDI (comparators: SGP, IDN, THA, VNM, PHL, CHN, KOR, IND)" how="Run `npm run ingest`." /></Panel>
  const sel = options.find(o => o.code === code) ?? options[0]
  const series = GROUPS[group].map(c => all.find(s => s.id === `WB.${sel.code}.${c}`)).filter(Boolean) as Series[]
  const bars = GROUPS[group].map(c => {
    const s = all.find(x => x.id === `WB.${sel.code}.${c}`)
    return { c: NAMES[c], [String(year)]: s?.obs.find(o => +o.p === year)?.v, [String(year2)]: s?.obs.find(o => +o.p === year2)?.v }
  })
  void bars; void latest
  const yrs = Array.from({ length: 35 }, (_, i) => ({ v: 1990 + i, l: String(1990 + i) }))
  return (
    <Panel title={sel.code === defaultCode ? title : 'Cross-country comparison'} series={series} timeframe={mode === 'time'}
      right={<><Select label="Indicator" value={sel.code!} onChange={setCode} options={options.map(o => ({ v: o.code!, l: `${o.title} (${o.unit})` }))} />
        <Select label="Group" value={group} onChange={setGroup} options={Object.keys(GROUPS).map(g => ({ v: g, l: g }))} />
        <Select label="View" value={mode} onChange={setMode} options={[{ v: 'time', l: 'Time series' }, { v: 'year', l: 'Compare years' }]} />
        {mode === 'year' && <><Select value={year} onChange={setYear} options={yrs} /><Select value={year2} onChange={setYear2} options={yrs} /></>}</>}>
      {from => mode === 'time'
        ? <TimeChart from={from} unit={sel.unit} lines={series.map(s => ({ key: s.country, label: NAMES[s.country] ?? s.country, series: s, color: s.country === 'MYS' ? '#0f1b2d' : undefined }))} />
        : <div className="overflow-auto"><table className="num w-full text-[12px]"><thead><tr className="border-b border-line text-left text-muted"><th className="py-1">Country</th><th>{year}</th><th>{year2}</th><th>Change</th></tr></thead><tbody>
          {GROUPS[group].map(c => { const s = all.find(x => x.id === `WB.${sel.code}.${c}`); const a = s?.obs.find(o => +o.p === year)?.v, b = s?.obs.find(o => +o.p === year2)?.v
            return <tr key={c} className={`border-b border-line ${c === 'MYS' ? 'font-semibold' : ''}`}><td className="py-1">{NAMES[c]}</td><td>{a?.toFixed(2) ?? 'n/a'}</td><td>{b?.toFixed(2) ?? 'n/a'}</td><td>{a !== undefined && b !== undefined ? (b - a).toFixed(2) : '—'}</td></tr> })}</tbody></table>
          <div className="mt-1 text-[11px] text-muted">Unit: {sel.unit}. “n/a” = the source has no value for that year; nothing is imputed.</div></div>}
    </Panel>
  )
}
