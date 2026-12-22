import { useMemo } from 'react'
import { useData } from '../lib/data'
import { kpis } from '../lib/kpis'
import { buildSummary } from '../lib/summary'
import { derive, latest } from '../lib/stats'
import { Kpi } from '../components/Kpi'
import { Releases } from '../components/Releases'
import { SplitChart, TimeChart } from '../components/charts'
import { Awaiting, Callout, Grid, Page, Panel, SourceLine } from '../components/ui'
import { downloadText } from '../lib/export'
import { go } from '../App'
import { scenarios } from '../content/outlook'
import { fmtPeriod, show } from '../lib/format'

const WBM = (c: string) => `WB.${c}.MYS`
/** Each entry: title, then [label, ...series ids tried in order] per line. */
const HEALTH: { title: string; ids: [string, ...string[]][]; zero?: boolean }[] = [
  { title: 'Inflation, year on year', ids: [['CPI', 'dosm.cpi.yoy', WBM('FP.CPI.TOTL.ZG')]], zero: true },
  { title: 'Unemployment rate', ids: [['Unemployment', 'dosm.lfs.u_rate', WBM('SL.UEM.TOTL.ZS')]] },
  { title: 'Ringgit per US dollar, annual average', ids: [['MYR per US$', WBM('PA.NUS.FCRF')]] },
  { title: 'Labour force participation', ids: [['Participation', 'dosm.lfs.p_rate', WBM('SL.TLF.CACT.ZS')]] },
  { title: 'Fiscal position, % of GDP', ids: [['Fiscal balance', WBM('GC.NLD.TOTL.GD.ZS')], ['Central government debt', WBM('GC.DOD.TOTL.GD.ZS')]], zero: true },
  { title: 'Investment, % of GDP', ids: [['Net FDI inflows', WBM('BX.KLT.DINV.WD.GD.ZS')], ['Fixed capital formation', WBM('NE.GDI.FTOT.ZS')]] },
]
export default function Overview() {
  const { wb, pick, loading, failed, all } = useData()
  const sum = useMemo(() => buildSummary(pick), [pick])
  const dx = pick('dosm.trade.exports.overall'), dm = pick('dosm.trade.imports.overall')
  const bal = derive('derived.tradebal', 'Trade balance (customs basis)', 'RM', dx, dm, (a, b) => a - b, 'Derived: exports − imports')
  const refs = [...new Set(sum.flatMap(s => s.refs))]
  const stat = (code: string, label: string, alt?: string) => { const s = (alt ? pick(alt) : undefined) ?? wb(code), l = latest(s); return <div className="flex justify-between border-b border-line py-1"><span>{label}</span><span className="num">{s && l ? <>{show(s, l.v)} <span className="text-muted">({fmtPeriod(l.p)})</span></> : <span className="text-muted">awaiting</span>}</span></div> }
  return (
    <Page title="Malaysia at a Glance" kicker="Current economic, trade, fiscal and social conditions from official statistics">
      {failed && <Callout tone="warn" title="The data could not be loaded">Check your connection, then <button className="link" onClick={() => location.reload()}>reload the page</button>.</Callout>}
      {!loading && !failed && !all.length && <Callout tone="warn" title="No datasets ingested yet">Run <code>npm run ingest</code> to pull official data. Every figure on this site comes from the ingestion pipeline; nothing is hard-coded or simulated.</Callout>}
      <div className="cells grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:max-md:col-span-2">{kpis.map(k => <Kpi key={k.key} def={k} />)}</div>
      <div className="grid gap-4 *:min-w-0 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Analytical summary" subtitle="Written by fixed rules from ingested figures. Not AI commentary."
          right={sum.length > 0 && <button className="ctl" onClick={() => downloadText('mesid-summary.txt', sum.map(s => s.text).join('\n') + '\n\nSources:\n' + refs.map(r => `${r.source.name} — ${r.source.url}`).join('\n'))}>Export summary</button>}>
          {sum.length ? <ul className="serif max-w-[72ch] text-[16px] leading-[1.5]">{sum.map((s, i) => <li key={i} className="border-b border-line-2 py-2 first:pt-0 last:border-0">{s.text}</li>)}</ul> : <Awaiting what="Automated summary" source="Ingested series" how="Appears once data are ingested." />}
          <SourceLine series={refs} />
        </Panel>
        <Panel title="Latest official releases" subtitle="Headlines from Malaysian institutions; each links to the original"><Releases limit={9} /></Panel>
      </div>
      <Grid cols={2}>
        <Panel title="Real GDP growth" subtitle="Quarterly: y/y and seasonally adjusted q/q (DOSM). Annual series on the Macroeconomy page." series={[pick('dosm.gdp_real.yoy'), pick('dosm.gdp_real.qoq_sa')]} timeframe={10}>
          {from => pick('dosm.gdp_real.yoy') ? <TimeChart from={from} zero lines={[{ key: 'y', label: 'Real GDP, y/y %', series: pick('dosm.gdp_real.yoy') }, { key: 'q', label: 'Real GDP, q/q % (seasonally adj.)', series: pick('dosm.gdp_real.qoq_sa') }]} /> : <TimeChart from={from} kind="bar" zero lines={[{ key: 'g', label: 'Real GDP growth (annual %)', series: wb('NY.GDP.MKTP.KD.ZG') }]} />}
        </Panel>
        <Panel title="Trade performance" subtitle="Monthly merchandise trade, customs basis, RM (DOSM)" series={[dx, dm, bal]} timeframe={10} note="Balance is derived (exports − imports).">
          {from => dx ? <TimeChart from={from} unit="RM" lines={[{ key: 'x', label: 'Exports', series: dx }, { key: 'm', label: 'Imports', series: dm }, { key: 'b', label: 'Balance (derived)', series: bal }]} /> : <TimeChart from={from} unit="US$" lines={[{ key: 'x', label: 'Exports (goods & services)', series: wb('NE.EXP.GNFS.CD') }, { key: 'm', label: 'Imports (goods & services)', series: wb('NE.IMP.GNFS.CD') }]} />}
        </Panel>
      </Grid>
      <h2 className="section">Economic health</h2>
      <div className="grid gap-3 md:grid-cols-2 *:min-w-0 xl:grid-cols-3">
        {HEALTH.map(h => { const lines = h.ids.map(([label, ...ids], i) => ({ key: 's' + i, label, series: pick(...ids) })); return (
          <Panel key={h.title} title={h.title} series={lines.map(l => l.series)} timeframe={10}>{from => lines.length > 1 ? <SplitChart from={from} lines={lines} zero={h.zero} /> : <TimeChart height={215} from={from} zero={h.zero} lines={lines} />}</Panel>) })}
      </div>
      <Grid cols={2}>
        <Panel noPng title="Social development highlights" series={[pick('dosm.hh_gini'), pick('dosm.hh_poverty.absolute'), pick('dosm.hh_income.median'), wb('SP.DYN.LE00.IN'), wb('IT.NET.USER.ZS'), wb('SE.TER.ENRR')]} note={<button className="link" onClick={() => go('social')}>Open Social Development</button>}>
          <div className="text-[12.5px]">{stat('SI.POV.GINI', 'Gini index', 'dosm.hh_gini')}{stat('SI.POV.NAHC', 'Absolute poverty rate', 'dosm.hh_poverty.absolute')}{stat('SP.DYN.LE00.IN', 'Life expectancy')}{stat('IT.NET.USER.ZS', 'Internet users')}{stat('SE.TER.ENRR', 'Tertiary enrolment')}{stat('', 'Median household income', 'dosm.hh_income.median')}{stat('SL.UEM.1524.ZS', 'Youth unemployment (15–24)', 'dosm.lfs.youth_u_rate')}</div>
        </Panel>
        <Panel className="self-start" title="Economic outlook: analytical scenarios" subtitle="Illustrative editor assumptions, not official forecasts" note={<button className="link" onClick={() => go('outlook')}>Open “Where are we heading?”</button>}>
          <table className="num w-full text-[12.5px]"><thead><tr className="border-b border-line text-left text-muted"><th>Scenario</th><th>Real GDP</th><th>Inflation</th></tr></thead><tbody>{scenarios.map(s => <tr key={s.key} className="border-b border-line"><td className="py-1">{s.name}</td><td>{s.growth}%</td><td>{s.inflation}%</td></tr>)}</tbody></table>
        </Panel>
      </Grid>
    </Page>
  )
}
