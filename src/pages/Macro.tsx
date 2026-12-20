import { useState } from 'react'
import { useData } from '../lib/data'
import { Awaiting, Callout, Grid, Page, Panel, Select } from '../components/ui'
import { Donut, TimeChart } from '../components/charts'
import { ComparePanel } from '../components/Compare'
import { derive, growthOf, latest, ratio } from '../lib/stats'

export default function Macro() {
  const { wb, pick, family, get } = useData()
  const [year, setYear] = useState(0)
  const [qsec, setQsec] = useState<Record<string, boolean>>({ p5: true, p3: true, p2: true, p4: true, p1: true })
  const [qi, setQi] = useState(0)
  const [on, setOn] = useState<Record<string, boolean>>({ srv: true, man: true, oth: true, agr: true })
  const srv = wb('NV.SRV.TOTL.ZS'), man = wb('NV.IND.MANF.ZS'), ind = wb('NV.IND.TOTL.ZS'), agr = wb('NV.AGR.TOTL.ZS')
  const oth = derive('derived.indexman', 'Industry excl. manufacturing (mining, construction, utilities)', '% of GDP', ind, man, (a, b) => a - b, 'Derived: industry − manufacturing')
  const resid = (() => { const s = derive('x', 'Taxes less subsidies on products & statistical discrepancy', '% of GDP', srv, derive('y', '', '', ind, agr, (a, b) => a + b, '')!, (a, b) => 100 - a - b, 'Derived residual'); return s })()
  const years = srv?.obs.map(o => o.p) ?? []; const yr = year || +(years[years.length - 1] ?? 0)
  const at = (s?: { obs: { p: string; v: number }[] }) => s?.obs.find(o => +o.p === yr)?.v
  const parts = [['Services', at(srv)], ['Manufacturing', at(man)], ['Industry excl. manufacturing', at(oth)], ['Agriculture', at(agr)], ['Taxes less subsidies / residual', at(resid)]].filter(p => p[1] !== undefined).map(p => ({ name: p[0] as string, value: Math.max(0, p[1] as number) }))
  const nominalGrowth = growthOf(wb('NY.GDP.MKTP.CN')); const realGrowth = wb('NY.GDP.MKTP.KD.ZG')
  const sectors = [['srv', 'Services', srv], ['man', 'Manufacturing', man], ['oth', 'Industry excl. manufacturing', oth], ['agr', 'Agriculture', agr]] as const
  const nx = wb('NE.RSB.GNFS.ZS')
  const SECT = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']; const LBL: Record<string, string> = { p0: 'GDP', p1: 'Agriculture', p2: 'Mining & quarrying', p3: 'Manufacturing', p4: 'Construction', p5: 'Services', p6: 'Import duties' }
  const DLBL: Record<string, string> = { e1: 'Private consumption', e2: 'Government consumption', e3: 'Gross fixed capital formation', e5: 'Exports', e6: 'Imports' }
  const sectorYoY = family('dosm.gdp_sector.yoy'); const demandYoY = family('dosm.gdp_demand.yoy')
  const tot = get('dosm.gdp_sector.abs.p0')
  const shares = SECT.map(c => ratio('derived.share.' + c, LBL[c] + ' share of real GDP', '%', get('dosm.gdp_sector.abs.' + c), tot, 100, 'Derived share of real GDP')).filter(Boolean) as NonNullable<ReturnType<typeof ratio>>[]
  return (
    <Page title="Macroeconomy" kicker="Economic performance and macroeconomic analysis">
      <Callout title="Reading growth figures">Real GDP is measured at constant prices (inflation removed); nominal GDP is at current prices. Growth rates here are <b>annual</b> % changes. Year-on-year and quarter-on-quarter quarterly growth are not shown until DOSM quarterly data are ingested.</Callout>
      <h2 className="serif text-[16px] font-semibold text-navy">Quarterly national accounts (DOSM, constant 2015 prices)</h2>
      {!pick('dosm.gdp_real.yoy') && <Awaiting what="Quarterly GDP (q/q and y/y), sectoral breakdown incl. mining & quarrying and construction separately" source="DOSM — Quarterly GDP via OpenDOSM / data.gov.my" how="Run `npm run ingest`." />}
      {pick('dosm.gdp_real.yoy') && <>
      <Grid cols={2}>
        <Panel title="Quarterly GDP growth: year-on-year vs quarter-on-quarter" subtitle="y/y compares with the same quarter a year earlier; q/q is seasonally adjusted vs the previous quarter. Do not compare their magnitudes directly." series={[pick('dosm.gdp_real.yoy'), pick('dosm.gdp_real.qoq_sa')]} timeframe>
          {from => <TimeChart from={from || new Date().getFullYear() - 12} zero lines={[{ key: 'y', label: 'y/y %', series: pick('dosm.gdp_real.yoy') }, { key: 'q', label: 'q/q % (seasonally adjusted)', series: pick('dosm.gdp_real.qoq_sa') }]} />}</Panel>
        <Panel title="Sector growth comparison (y/y, quarterly)" subtitle="Toggle sectors to compare" series={sectorYoY} timeframe
          right={<>{SECT.filter(c => c !== 'p0' && c !== 'p6').map(c => <label key={c} className="flex items-center gap-0.5"><input type="checkbox" checked={!!qsec[c]} onChange={e => setQsec({ ...qsec, [c]: e.target.checked })} />{LBL[c].split(' ')[0]}</label>)}</>}>
          {from => <TimeChart from={from || new Date().getFullYear() - 8} zero lines={SECT.filter(c => qsec[c]).map(c => ({ key: c, label: LBL[c], series: get('dosm.gdp_sector.yoy.' + c) }))} />}</Panel>
        <Panel title="Sectoral contribution: share of real GDP (stacked)" subtitle="Derived: sector real value added ÷ real GDP; excludes import duties" series={shares} timeframe note="Shares of constant-price (2015) value added; they differ from current-price shares because relative prices change.">
          {from => <TimeChart from={from || new Date().getFullYear() - 10} kind="area" stacked unit="%" lines={SECT.filter(c => c !== 'p0' && c !== 'p6').map(c => ({ key: c, label: LBL[c], series: shares.find(x => x.id.endsWith('.' + c)) }))} />}</Panel>
        <Panel title="GDP composition (real, by sector)" subtitle="Shares of real GDP for the selected quarter" series={shares}
          right={<Select label="Quarter" value={qi} onChange={setQi} options={[...(shares[0]?.obs ?? [])].reverse().map((o, i) => ({ v: i, l: o.p }))} />}>
          {(() => { const idx = (shares[0]?.obs.length ?? 1) - 1 - qi; const parts = SECT.filter(c => c !== 'p0').map(c => ({ name: LBL[c], value: shares.find(x => x.id.endsWith('.' + c))?.obs[idx]?.v ?? 0 })).filter(p => p.value > 0); return parts.length ? <Donut parts={parts} /> : null })()}</Panel>
        <Panel title="Expenditure side: real growth by component (y/y)" series={demandYoY} timeframe>
          {from => <TimeChart from={from || new Date().getFullYear() - 8} zero lines={['e1', 'e2', 'e3', 'e5', 'e6'].map(c => ({ key: c, label: DLBL[c], series: get('dosm.gdp_demand.yoy.' + c) }))} />}</Panel>
        <Panel title="GDP: real vs nominal, quarterly levels" series={[pick('dosm.gdp_real.abs'), pick('dosm.gdp_nominal.abs')]} timeframe note="Real is in constant 2015 prices; nominal in current prices. Different bases — the gap reflects the price level.">
          {from => <TimeChart from={from || new Date().getFullYear() - 12} unit="RM million" lines={[{ key: 'r', label: 'Real GDP', series: pick('dosm.gdp_real.abs') }, { key: 'n', label: 'Nominal GDP', series: pick('dosm.gdp_nominal.abs') }]} />}</Panel>
      </Grid></>}
      <h2 className="serif pt-2 text-[16px] font-semibold text-navy">Annual series (World Bank WDI)</h2>
      <Grid cols={2}>
        <Panel title="Real GDP growth, historical" subtitle="Annual % change, constant prices" series={[realGrowth, wb('NY.GDP.PCAP.KD.ZG')]} timeframe>{from => <TimeChart from={from} zero lines={[{ key: 'a', label: 'Real GDP', series: realGrowth }, { key: 'b', label: 'Real GDP per capita', series: wb('NY.GDP.PCAP.KD.ZG') }]} />}</Panel>
        <Panel title="Real vs nominal GDP growth" subtitle="Nominal growth derived from consecutive annual current-price levels" series={[realGrowth, nominalGrowth]} timeframe note="The gap between the lines reflects price changes (the GDP deflator), not extra real output.">{from => <TimeChart from={from} zero lines={[{ key: 'r', label: 'Real growth', series: realGrowth }, { key: 'n', label: 'Nominal growth (derived)', series: nominalGrowth }]} />}</Panel>
        <Panel title="GDP levels: nominal vs real" subtitle="RM; real series is in constant local-currency units of the World Bank base year" series={[wb('NY.GDP.MKTP.CN'), wb('NY.GDP.MKTP.KN')]} timeframe>{from => <TimeChart from={from} unit="RM" lines={[{ key: 'n', label: 'Nominal GDP (current RM)', series: wb('NY.GDP.MKTP.CN') }, { key: 'r', label: 'Real GDP (constant RM)', series: wb('NY.GDP.MKTP.KN') }]} />}</Panel>
        <Panel title="GDP per capita trajectory" subtitle="Nominal; RM and US$ on separate series" series={[wb('NY.GDP.PCAP.CN'), wb('NY.GDP.PCAP.CD'), wb('NY.GNP.PCAP.CN')]} timeframe>{from => <TimeChart from={from} lines={[{ key: 'rm', label: 'GDP per capita (RM)', series: wb('NY.GDP.PCAP.CN') }, { key: 'gni', label: 'GNI per capita (RM)', series: wb('NY.GNP.PCAP.CN') }, { key: 'usd', label: 'GDP per capita (US$)', series: wb('NY.GDP.PCAP.CD') }]} />}</Panel>
      </Grid>
      <Grid cols={2}>
        <Panel title="Sectoral contribution to GDP — compare sectors" subtitle="Value added, % of GDP. Toggle sectors to compare." series={[srv, man, oth, agr]} timeframe
          right={<>{sectors.map(([k, l]) => <label key={k} className="flex items-center gap-0.5"><input type="checkbox" checked={on[k]} onChange={e => setOn({ ...on, [k]: e.target.checked })} />{l.split(' ')[0]}</label>)}</>}>
          {from => <TimeChart from={from} kind="area" stacked unit="%" lines={sectors.filter(s => on[s[0]]).map(s => ({ key: s[0], label: s[1], series: s[2] }))} />}
        </Panel>
        <Panel title="GDP composition (production side)" subtitle="Shares of GDP for the selected year" series={[srv, man, ind, agr]}
          right={<Select label="Year" value={yr} onChange={setYear} options={[...years].reverse().map(y => ({ v: +y, l: y }))} />}
          note="Residual = taxes less subsidies on products and statistical discrepancy, derived as 100 − (services + industry + agriculture).">
          {parts.length ? <Donut parts={parts} /> : <Awaiting what="GDP composition" source="World Bank WDI / DOSM" />}
        </Panel>
      </Grid>
      <Grid cols={2}>
        <Panel title="Expenditure composition (% of GDP)" series={[wb('NE.CON.PRVT.ZS'), wb('NE.CON.GOVT.ZS'), wb('NE.GDI.FTOT.ZS'), nx]} timeframe>{from => <TimeChart from={from} zero lines={[{ key: 'h', label: 'Household consumption', series: wb('NE.CON.PRVT.ZS') }, { key: 'g', label: 'Government consumption', series: wb('NE.CON.GOVT.ZS') }, { key: 'i', label: 'Gross fixed capital formation', series: wb('NE.GDI.FTOT.ZS') }, { key: 'x', label: 'Net exports', series: nx }]} />}</Panel>
        <div className="space-y-3">
          <Callout title="Mining and construction">Mining &amp; quarrying and construction are reported separately in the quarterly DOSM section above. World Bank “industry” (below) bundles mining, construction, utilities and manufacturing.</Callout>
        </div>
      </Grid>
      <ComparePanel />
      {latest(realGrowth) === undefined && <></>}
    </Page>
  )
}
