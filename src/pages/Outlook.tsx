import { useState } from 'react'
import { useData } from '../lib/data'
import { institutions, issues, researchers, scenarios } from '../content/outlook'
import { Awaiting, Badge, Callout, Grid, Page, Panel } from '../components/ui'
import { axis, Legend_ } from '../components/charts'
import { latest, niceTicks } from '../lib/stats'
import { show } from '../lib/format'
import { downloadText } from '../lib/export'
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

const SCEN: Record<string, string> = { base: '#3b6ea5', up: '#1a9c86', down: '#d9772b' }
export default function Outlook() {
  const { wb } = useData()
  const [open, setOpen] = useState<string | null>(null)
  const [vals, setVals] = useState(Object.fromEntries(scenarios.map(s => [s.key, { g: s.growth, i: s.inflation }])))
  const [show_, setShow] = useState<Record<string, boolean>>({ base: true, up: true, down: true })
  const hist = wb('NY.GDP.MKTP.KD.ZG'); const last = latest(hist)
  const years = [2026, 2027, 2028, 2029, 2030]
  const rows = years.map((y, k) => ({ y, ...Object.fromEntries(scenarios.map(s => [s.key, +(100 * Math.pow(1 + vals[s.key].g / 100, k + 1)).toFixed(1)])) }))
  const ticks = niceTicks(...(xs => [Math.min(...xs), Math.max(...xs)] as const)([100, ...rows.flatMap(r => scenarios.map(s => (r as Record<string, number>)[s.key]))]))
  const issue = issues[0]
  const refs = [...researchers.flatMap(r => r.works.map(w => w.cite)), ...institutions.map(i => `${i.name} — ${i.url}`)]
  return (
    <Page title="Malaysia: Where Are We Heading?" kicker="Economic outlook and analyst perspectives">
      <Callout title="Balanced by design">Perspectives are organised by <i>argument</i>, not by person. No quotation, forecast or opinion is attributed to any named researcher unless it is linked to a specific publication; the “associated” mappings reflect research focus and must be validated by attaching citations. No analyst is forced into a school.</Callout>
      <h2 className="section">Issue: {issue.title}</h2>
      <p className="text-[12.5px] text-muted">{issue.question}</p>
      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">{issue.perspectives.map(p => (
        <section key={p.key} className="border border-line bg-white p-3 text-[12.5px]">
          <h3 className="font-semibold text-navy">{p.key}. {p.label}</h3><div className="mb-1 text-[11px] text-muted">{p.schools}</div>
          <p className="mb-2"><b>Main argument.</b> {p.argument}</p>
          <button className="link" onClick={() => setOpen(open === p.key ? null : p.key)}>{open === p.key ? 'Hide detail' : 'Evidence, assumptions, weaknesses, policy, sources'}</button>
          {open === p.key && <div className="mt-2 space-y-1.5 border-t border-line pt-2">
            <div><b>Supporting evidence:</b><ul className="list-disc pl-4">{p.evidence.map(e => <li key={e}>{e}</li>)}</ul></div>
            <div><b>Dashboard indicators:</b>{p.indicators.map(i => { const s = wb(i.code), l = latest(s); return <div key={i.code} className="flex justify-between"><span>{i.label}</span><span className="num">{s && l ? `${show(s, l.v)} (${l.p})` : 'awaiting'}</span></div> })}</div>
            <div><b>Assumptions:</b> {p.assumptions}</div><div><b>Potential weaknesses:</b> {p.weaknesses}</div><div><b>Policy implications:</b> {p.policy}</div><div><b>Relevant researcher / institution:</b> {p.who}</div></div>}
        </section>))}</div>

      <Panel title="Analytical scenarios 2026–2030" subtitle="Analytical scenarios, not official forecasts. Numeric assumptions are illustrative editor inputs, editable below.">
        <div className="mb-2 flex flex-wrap items-center gap-3 text-[12px]">{scenarios.map(s => <label key={s.key} className="flex items-center gap-1"><input type="checkbox" checked={show_[s.key]} onChange={e => setShow({ ...show_, [s.key]: e.target.checked })} />{s.name}</label>)}
          <Badge kind="projected">Scenario</Badge>{last && <span className="text-muted">Latest actual real GDP growth: {show(hist, last.v)} ({last.p}) — {hist?.source.name}</span>}</div>
        <div className="grid gap-3 lg:grid-cols-[2fr_3fr]">
          <div>
            <div className="num mb-1 text-[11.5px] text-muted">Real GDP index (2025 = 100) implied by constant annual growth assumption</div>
            <Legend_ items={scenarios.filter(s => show_[s.key]).map(s => ({ label: s.name, color: SCEN[s.key] }))} />
            <ResponsiveContainer width="100%" height={230}><LineChart data={[{ y: 2025, base: 100, up: 100, down: 100 }, ...rows.map(r => ({ ...r }))]} margin={{ left: 0, right: 8, top: 6 }}>
              <CartesianGrid stroke="#eceff3" vertical={false} /><XAxis dataKey="y" {...axis} /><YAxis {...axis} axisLine={false} width={40} interval={0} ticks={ticks} domain={[ticks[0], ticks[ticks.length - 1]]} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 0 }} />
              {scenarios.filter(s => show_[s.key]).map(s => <Line key={s.key} dataKey={s.key} name={s.name} stroke={SCEN[s.key]} strokeWidth={2} dot isAnimationActive={false} />)}
            </LineChart></ResponsiveContainer>
          </div>
          <div className="overflow-auto"><table className="w-full text-[12px]"><thead><tr className="border-b border-navy text-left"><th className="w-28 py-1"></th>{scenarios.filter(s => show_[s.key]).map(s => <th key={s.key}>{s.name}</th>)}</tr></thead><tbody>
            <tr className="border-b border-line"><td className="py-1 font-semibold">Real GDP growth (% p.a.)</td>{scenarios.filter(s => show_[s.key]).map(s => <td key={s.key}><input type="number" step="0.1" aria-label={`${s.name}: GDP growth`} value={vals[s.key].g} onChange={e => setVals({ ...vals, [s.key]: { ...vals[s.key], g: +e.target.value } })} className="ctl num w-20 text-ink" /></td>)}</tr>
            <tr className="border-b border-line"><td className="py-1 font-semibold">Inflation (% p.a.)</td>{scenarios.filter(s => show_[s.key]).map(s => <td key={s.key}><input type="number" step="0.1" aria-label={`${s.name}: inflation`} value={vals[s.key].i} onChange={e => setVals({ ...vals, [s.key]: { ...vals[s.key], i: +e.target.value } })} className="ctl num w-20 text-ink" /></td>)}</tr>
            {([['Narrative', 'narrative'], ['Investment', 'investment'], ['Employment', 'employment'], ['Trade', 'trade'], ['Fiscal', 'fiscal'], ['Household welfare', 'welfare'], ['Key risks', 'risks'], ['Opportunities', 'opportunities']] as const).map(([l, k]) => <tr key={k} className="border-b border-line align-top"><td className="py-1 font-semibold">{l}</td>{scenarios.filter(s => show_[s.key]).map(s => <td key={s.key} className="pr-2">{s[k]}</td>)}</tr>)}
          </tbody></table></div>
        </div>
      </Panel>

      <Grid cols={2}>
        <Panel title="Researchers & economists to monitor" subtitle="Research focus per project brief; affiliations unverified until confirmed" className="overflow-auto">
          <ul className="space-y-2 text-[12.5px]">{researchers.map(r => <li key={r.name} className="border-b border-line pb-1.5"><div className="font-semibold text-navy">{r.name} <Badge kind={r.affiliationVerified ? 'actual' : 'awaiting'}>{r.affiliationVerified ? 'affiliation verified' : 'affiliation to verify'}</Badge></div>
            <div><b>Focus:</b> {r.focus}</div><div className="text-muted">Last known: {r.lastKnownAffiliation}</div>
            {r.works.length ? <ul className="list-disc pl-4">{r.works.map(w => <li key={w.cite}>{w.cite}{w.note && <span className="text-muted"> — {w.note}</span>}</li>)}</ul> : <div className="text-muted">Publications awaiting curation: no quotations or forecasts are attributed.</div>}
            {r.note && <div className="text-[11px] italic text-muted">{r.note}</div>}</li>)}</ul>
        </Panel>
        <div className="space-y-3">
          <Panel title="Institutions to monitor"><ul className="space-y-1 text-[12.5px]">{institutions.map(i => <li key={i.name}><a className="font-semibold link" href={i.url} target="_blank" rel="noreferrer">{i.name}</a> — {i.products}</li>)}</ul><div className="mt-1 text-[11px] text-muted">The brief lists ISIS Malaysia twice; it appears once here. “Selected university research centres” are to be added by editors.</div></Panel>
          <Awaiting what="Compare analyst projections (GDP, inflation, OPR) side by side across World Bank, IMF, ADB, BNM, OECD, MIER and others" source="Published outlook documents" how="Add each projection (value, vintage date, document link) via data/manual/*.json with status “projected”. The comparison table renders automatically." />
          <button className="ctl" onClick={() => downloadText('mesid-research-references.txt', refs.join('\n'))}>Download research references</button>
        </div>
      </Grid>
    </Page>
  )
}
