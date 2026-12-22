import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { Awaiting, Badge, Callout, Grid, Page, Panel, Select } from '../components/ui'
import { SplitChart, TimeChart } from '../components/charts'
import { annualAvg, growthOf, latest, ratio, yoyOf } from '../lib/stats'
import { fmt, fmtPeriod, show } from '../lib/format'
import type { Series } from '../lib/types'

// Tile-grid layout (approximate geography; no boundary data used). Keys are DOSM state names.
const TILES: Record<string, [string, number, number]> = {
  Perlis: ['Perlis', 0, 0], Kedah: ['Kedah', 1, 0], 'Pulau Pinang': ['Penang', 0, 1], Kelantan: ['Kelantan', 3, 0], Perak: ['Perak', 1, 1], Terengganu: ['Terengganu', 4, 0], Pahang: ['Pahang', 3, 1],
  Selangor: ['Selangor', 1, 2], 'W.P. Kuala Lumpur': ['Kuala Lumpur', 2, 2], 'W.P. Putrajaya': ['Putrajaya', 3, 2], 'Negeri Sembilan': ['N. Sembilan', 2, 3], Melaka: ['Melaka', 2, 4], Johor: ['Johor', 3, 4],
  Sarawak: ['Sarawak', 6, 3], 'W.P. Labuan': ['Labuan', 7, 2], Sabah: ['Sabah', 8, 2],
}
const KEY_STATES = ['W.P. Kuala Lumpur', 'Selangor', 'Johor', 'Pulau Pinang', 'Perak', 'Kelantan', 'Sabah', 'Sarawak']
const METRICS: Record<string, { prefix: string; label: string; hiBad?: boolean; dp?: number }> = {
  'Median household income': { prefix: 'dosm.state.income_median', label: 'RM/month' }, 'Mean household income': { prefix: 'dosm.state.income_mean', label: 'RM/month' },
  'Absolute poverty rate': { prefix: 'dosm.state.poverty', label: '% of households', hiBad: true }, 'Gini coefficient': { prefix: 'dosm.state.gini', label: '0–1', hiBad: true, dp: 3 },
  'Unemployment rate': { prefix: 'dosm.state.u_rate', label: '% of labour force', hiBad: true },
}

export default function Social() {
  const { wb, pick, get, family } = useData()
  const [metric, setMetric] = useState('Median household income')
  const [pi, setPi] = useState(0)
  const L = (key: string, label: string, series?: Series) => ({ key, label, series })
  const tile = (code: string, label: string, alt?: string) => { const s = (alt ? pick(alt) : undefined) ?? wb(code); const l = latest(s); return { s, label, l } }
  const tiles = [tile('', 'Median household income', 'dosm.hh_income.median'), tile('', 'Absolute poverty rate', 'dosm.hh_poverty.absolute'), tile('SI.POV.GINI', 'Gini', 'dosm.hh_gini'), tile('', 'Median monthly wage', 'dosm.wages.median'), tile('SL.UEM.1524.ZS', 'Youth unemployment (15–24)', 'dosm.lfs.youth_u_rate'), tile('SP.DYN.LE00.IN', 'Life expectancy'), tile('IT.NET.USER.ZS', 'Internet users'), tile('SE.TER.ENRR', 'Tertiary enrolment'), tile('SL.TLF.CACT.FE.ZS', 'Female LFPR (modelled)'), tile('SE.ENR.PRSC.FM.ZS', 'Gender parity, enrolment')]

  // derived: CPI calendar-year average and real incomes / wages
  const cpiAvg = useMemo(() => annualAvg(get('dosm.cpi.index')), [get])
  const cpiInfl = useMemo(() => { const y = yoyOf(cpiAvg); return y ? { ...y, title: 'CPI inflation, calendar-year average (derived)' } : undefined }, [cpiAvg])
  const medInc = pick('dosm.hh_income.median'), medWage = pick('dosm.wages.median')
  const realInc = ratio('derived.realinc', 'Median household income, CPI-deflated', 'index', medInc, cpiAvg, 100, 'Derived: nominal ÷ CPI (calendar-year average) × 100')
  const wageG = growthOf(medWage), wageGap = (() => { const w = latest(wageG), c = cpiInfl?.obs.find(o => o.p === w?.p); return w && c ? { w, c, gap: w.v - c.v } : undefined })()
  const incChange = (() => { if (!medInc || medInc.obs.length < 2) return undefined; const a = medInc.obs[medInc.obs.length - 1], b = medInc.obs[medInc.obs.length - 2]; const ca = cpiAvg?.obs.find(o => o.p === a.p), cb = cpiAvg?.obs.find(o => o.p === b.p); const nom = (a.v / b.v - 1) * 100; return { a, b, nom, real: ca && cb ? ((a.v / ca.v) / (b.v / cb.v) - 1) * 100 : undefined, infl: ca && cb ? (ca.v / cb.v - 1) * 100 : undefined } })()

  // state map
  const fam = family(METRICS[metric].prefix)
  const periods = [...new Set(fam.flatMap(s => s.obs.map(o => o.p)))].sort().reverse()
  const per = periods[pi] ?? periods[0]
  const vals = fam.map(s => ({ s, state: s.split ?? '', v: s.obs.find(o => o.p === per)?.v })).filter(x => TILES[x.state])
  const have = vals.filter(x => x.v !== undefined) as { s: Series; state: string; v: number }[]
  const lo = Math.min(...have.map(x => x.v)), hi = Math.max(...have.map(x => x.v))
  const shade = (v: number) => { const t = hi === lo ? 0.5 : (v - lo) / (hi - lo); const a = METRICS[metric].hiBad ? [181, 58, 58] : [59, 110, 165]; return `rgba(${a[0]},${a[1]},${a[2]},${0.12 + 0.5 * t})` }
  const stateGrowth = family('dosm.state.income_median').map(s => { const a = s.obs[s.obs.length - 1], b = s.obs[s.obs.length - 2]; const c = family('dosm.state.cpi').find(x => x.split === s.split); const ca = annualAvg(c); const x = ca?.obs.find(o => o.p === a?.p), y = ca?.obs.find(o => o.p === b?.p)
    return a && b && TILES[s.split ?? ''] ? { state: s.split!, a, b, nom: (a.v / b.v - 1) * 100, real: x && y ? ((a.v / x.v) / (b.v / y.v) - 1) * 100 : undefined } : undefined }).filter(Boolean).sort((p, q) => (q!.real ?? q!.nom) - (p!.real ?? p!.nom)) as { state: string; a: { p: string; v: number }; b: { p: string; v: number }; nom: number; real?: number }[]
  const dp = METRICS[metric].dp

  return (
    <Page title="Social Development" kicker="Does growth translate into living standards?">
      <div className="cells grid grid-cols-2 lg:grid-cols-5">{tiles.map(t => (
        <div key={t.label} className="px-3 py-2.5"><div className="text-[12.5px] font-medium text-ink">{t.label}</div>
          {t.s && t.l ? <><div className="num text-[21px] font-semibold leading-8 text-navy">{show(t.s, t.l.v)}</div><div className="text-[11px] text-muted">{fmtPeriod(t.l.p)} · <Badge kind={t.l.s ?? t.s.status} /> · {t.s.source.name.startsWith('Dep') ? 'DOSM' : 'World Bank'}</div></> : <div className="mt-1 text-[11.5px] text-muted">Awaiting integration</div>}</div>))}</div>

      <Grid cols={2}>
        <Panel title="Household income (survey years)" subtitle="Nominal RM per month. Surveys are irregular, so points are not evenly spaced." series={[pick('dosm.hh_income.median'), pick('dosm.hh_income.mean')]} timeframe>{from => <TimeChart from={from} unit="RM" lines={[L('m', 'Median', pick('dosm.hh_income.median')), L('a', 'Mean', pick('dosm.hh_income.mean'))]} />}</Panel>
        <Panel title="Poverty (DOSM)" subtitle="Share of households" series={[pick('dosm.hh_poverty.absolute'), pick('dosm.hh_poverty.hardcore'), pick('dosm.hh_poverty.relative')]} timeframe note="Absolute poverty is measured against the Poverty Line Income; relative poverty is available only for some years. Methodology revisions affect comparability across time — consult DOSM notes.">{from => <TimeChart from={from} lines={[L('a', 'Absolute', pick('dosm.hh_poverty.absolute')), L('h', 'Hardcore', pick('dosm.hh_poverty.hardcore')), L('r', 'Relative', pick('dosm.hh_poverty.relative'))]} />}</Panel>
        <Panel title="Inequality: Gini coefficient" subtitle="DOSM household income (0–1)" series={[pick('dosm.hh_gini')]} timeframe note="0 means equal incomes, 1 means one household earns everything. Values come from irregular surveys.">{from => <TimeChart from={from} lines={[L('g', 'Gini', pick('dosm.hh_gini'))]} />}</Panel>
        <Panel title="Wages (DOSM, annual)" subtitle="Median and mean monthly wages of employees, nominal RM" series={[pick('dosm.wages.median'), pick('dosm.wages.mean')]} timeframe>{from => <TimeChart from={from} unit="RM" lines={[L('m', 'Median', pick('dosm.wages.median')), L('a', 'Mean', pick('dosm.wages.mean'))]} />}</Panel>
        <Panel title="Unemployment: overall and youth" subtitle="Monthly, Labour Force Survey (DOSM)" series={[pick('dosm.lfs.u_rate'), pick('dosm.lfs.youth_u_rate')]} timeframe={10}>{from => <TimeChart from={from} lines={[L('u', 'Unemployment rate', pick('dosm.lfs.u_rate')), L('y', 'Youth (15–24)', pick('dosm.lfs.youth_u_rate'))]} />}</Panel>
        <Panel title="Employment by sector (share of employment, ILO modelled)" series={[wb('SL.AGR.EMPL.ZS'), wb('SL.IND.EMPL.ZS'), wb('SL.SRV.EMPL.ZS')]} timeframe>{from => <TimeChart from={from} kind="area" stacked lines={[L('a', 'Agriculture', wb('SL.AGR.EMPL.ZS')), L('i', 'Industry', wb('SL.IND.EMPL.ZS')), L('s', 'Services', wb('SL.SRV.EMPL.ZS'))]} />}</Panel>
        <Panel className="xl:col-span-2" title="Human development indicators" series={[wb('SP.DYN.LE00.IN'), wb('SE.TER.ENRR'), wb('SE.SEC.ENRR'), wb('IT.NET.USER.ZS')]} timeframe>{from => <SplitChart height={70} from={from} lines={[L('l', 'Life expectancy (yrs)', wb('SP.DYN.LE00.IN')), L('t', 'Tertiary enrolment (%)', wb('SE.TER.ENRR')), L('s', 'Secondary enrolment (%)', wb('SE.SEC.ENRR')), L('n', 'Internet users (%)', wb('IT.NET.USER.ZS'))]} />}</Panel>
      </Grid>
      <Awaiting what="Underemployment, informal employment, graduate unemployment, CPI by category (food, housing, transport, health), household expenditure, household debt-to-income, Human Development Index, gender development index, healthcare access" source="DOSM (LFS, CPI by division, HES), BNM, UNDP HDR" how="Add via OpenDOSM connector (find catalogue ids) or CSV import; UNDP HDR via CSV." />

      <Panel noPng title="Regional inequality map" subtitle="Tile-grid layout (approximate geography; no boundary data used). Darker = higher value."
        right={<><Select label="Metric" value={metric} onChange={m => { setMetric(m); setPi(0) }} options={Object.keys(METRICS).map(m => ({ v: m, l: m }))} /><Select label="Period" value={pi} onChange={setPi} options={periods.slice(0, 40).map((p, i) => ({ v: i, l: fmtPeriod(p) }))} /></>} series={fam}>
        {have.length ? <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
          <div className="overflow-x-auto"><div className="relative mx-auto h-[250px] w-[536px]">{Object.entries(TILES).map(([k, [n, c, r]]) => { const v = vals.find(x => x.state === k)?.v; return <div key={k} title={`${k}: ${v === undefined ? 'no value in this period' : fmt(v, '', dp)}`} className="absolute flex h-[42px] w-[58px] flex-col items-center justify-center border border-white p-0.5 text-center text-[10px] leading-tight tracking-tight" style={{ left: c * 60, top: r * 46, background: v === undefined ? '#eee' : shade(v), color: '#0f1b2d' }}><b>{n}</b><span className="num">{v === undefined ? 'n/a' : fmt(v, '', dp)}</span></div> })}</div></div>
          <table className="num w-full text-[12px]"><thead><tr className="border-b border-line text-left text-muted"><th className="py-1">Rank</th><th>State</th><th>{metric} ({fmtPeriod(per ?? '')})</th></tr></thead><tbody>
            {[...have].sort((a, b) => b.v - a.v).map((x, i) => <tr key={x.state} className={`border-b border-line ${KEY_STATES.includes(x.state) ? 'bg-accent-soft' : ''}`}><td className="py-0.5">{i + 1}</td><td>{x.state}</td><td>{fmt(x.v, '', dp)} <span className="text-muted">{METRICS[metric].label}</span></td></tr>)}</tbody></table>
        </div> : <Awaiting what="State-level data" source="DOSM — HIES / LFS by state" how="Run `npm run ingest`." />}
        <div className="mt-1 text-[11px] text-muted">Highlighted rows: Kuala Lumpur, Selangor, Johor, Penang, Perak, Kelantan, Sabah, Sarawak. States without a value in the chosen period are shown as n/a (survey years differ by metric).</div>
      </Panel>

      <h2 className="section">Growth vs. Living Standards</h2>
      <Callout title="How to read this section">Answers are built from DOSM series; “derived” figures deflate nominal values with DOSM’s headline CPI (calendar-year average). They are indicative: CPI measures average price change, not any household’s cost of living, and survey intervals are irregular.</Callout>
      <Grid cols={2}>
        <Panel title="Is GDP growth translating into higher household income?" series={[medInc, cpiAvg, realInc, wb('NY.GDP.PCAP.KD.ZG'), wb('NE.CON.PRVT.PC.KD.ZG')]} timeframe
          note={incChange ? <>Between the last two surveys ({incChange.b.p}→{incChange.a.p}) median household income rose <b className="num">{incChange.nom.toFixed(1)}%</b> nominal{incChange.real !== undefined && <>, with average CPI up <b className="num">{incChange.infl!.toFixed(1)}%</b>, i.e. about <b className="num">{incChange.real.toFixed(1)}%</b> in real terms (derived)</>}. Compare with real GDP per capita growth (World Bank) in the second chart.</> : undefined}>
          {from => <TimeChart from={from} lines={[L('r', 'Median household income, CPI-deflated (index)', realInc)]} />}</Panel>
        <Panel title="Growth of GDP per capita vs household consumption per capita (World Bank proxies)" series={[wb('NY.GDP.PCAP.KD.ZG'), wb('NE.CON.PRVT.PC.KD.ZG')]} timeframe>{from => <TimeChart from={from} zero lines={[L('g', 'Real GDP per capita growth', wb('NY.GDP.PCAP.KD.ZG')), L('h', 'Real household consumption per capita growth', wb('NE.CON.PRVT.PC.KD.ZG'))]} />}</Panel>
        <Panel title="Are wages growing faster than inflation?" series={[medWage, cpiAvg]} timeframe
          note={wageGap ? <>In {wageGap.w.p}, median monthly wages grew <b className="num">{wageGap.w.v.toFixed(1)}%</b> versus average CPI inflation of <b className="num">{wageGap.c.v.toFixed(1)}%</b>: a gap of <b className="num">{wageGap.gap >= 0 ? '+' : ''}{wageGap.gap.toFixed(1)} pp</b> (derived).</> : undefined}>
          {from => <TimeChart from={from} zero lines={[L('w', 'Median wage growth (derived, annual %)', wageG), L('c', 'CPI inflation, calendar-year average (derived, %)', cpiInfl)]} />}</Panel>
        <Panel title="Is inequality improving or worsening?" series={[pick('dosm.hh_gini'), wb('SI.POV.GINI')]} timeframe note="Gini values come from irregular surveys; small changes may be within sampling error.">{from => <TimeChart from={from} lines={[L('g', 'Gini (DOSM, 0–1)', pick('dosm.hh_gini'))]} />}</Panel>
      </Grid>
      <Panel noPng title="Which states are benefiting most?" subtitle={`Growth in median household income between the last two surveys; real = deflated by each state's CPI (calendar-year average) where available`} series={family('dosm.state.income_median')}>
        {stateGrowth.length ? <table className="num w-full text-[12px]"><thead><tr className="border-b border-line text-left text-muted"><th className="py-1">State</th><th>{stateGrowth[0].b.p} (RM)</th><th>{stateGrowth[0].a.p} (RM)</th><th>Nominal growth</th><th>Real growth (derived)</th></tr></thead><tbody>
          {stateGrowth.map(r => <tr key={r.state} className={`border-b border-line ${KEY_STATES.includes(r.state) ? 'bg-accent-soft font-medium' : ''}`}><td className="py-0.5">{r.state}</td><td>{fmt(r.b.v)}</td><td>{fmt(r.a.v)}</td><td>{r.nom.toFixed(1)}%</td><td>{r.real === undefined ? 'n/a' : r.real.toFixed(1) + '%'}</td></tr>)}</tbody></table> : <Awaiting what="State income growth" source="DOSM HIES by state" />}
      </Panel>
      <Grid cols={2}>
        <Awaiting what="Are young graduates obtaining quality employment? (graduate unemployment, skills-mismatch, graduate wages)" source="DOSM — Graduates Statistics / Graduate Tracer Study (MOHE)" how="Youth unemployment (15–24) above is only a proxy." />
        <Awaiting what="Is housing becoming more affordable? (house-price-to-income ratio, rent burden)" source="NAPIC / DOSM Household Income Survey; Khazanah Research Institute housing affordability studies" how="Needs a house-price series; median household income is already ingested." />
      </Grid>
    </Page>
  )
}
