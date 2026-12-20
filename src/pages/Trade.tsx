import { useState } from 'react'
import { useData } from '../lib/data'
import { Awaiting, Callout, Grid, Page, Panel, Select } from '../components/ui'
import { Donut, TimeChart } from '../components/charts'
import { ComparePanel } from '../components/Compare'
import { derive, growthOf, yoyOf } from '../lib/stats'
import { fmt } from '../lib/format'

const PARTNERS = ['ASEAN', 'China', 'United States', 'European Union', 'Japan', 'South Korea', 'India', 'Other major markets']
const SECTIONS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

export default function Trade() {
  const { wb, pick, get } = useData()
  const [flow, setFlow] = useState<'exports' | 'imports'>('exports')
  const x = wb('NE.EXP.GNFS.CD'), m = wb('NE.IMP.GNFS.CD')
  const bal = derive('derived.tradebal', 'Trade balance (goods & services)', 'US$ (current)', x, m, (a, b) => a - b, 'Derived: exports − imports')
  const tot = derive('derived.tradetotal', 'Total trade (exports + imports)', 'US$ (current)', x, m, (a, b) => a + b, 'Derived: exports + imports')
  const dx = pick('dosm.trade.exports.overall'), dm = pick('dosm.trade.imports.overall')
  const dbal = derive('derived.dbal', 'Trade balance (customs basis)', 'RM', dx, dm, (a, b) => a - b, 'Derived: exports − imports')
  const dtot = derive('derived.dtot', 'Total trade (customs basis)', 'RM', dx, dm, (a, b) => a + b, 'Derived: exports + imports')
  // trailing-12-month section values
  const secs = SECTIONS.map(c => get(`dosm.trade.${flow}.${c}`)).filter(Boolean)
  const last = dx?.obs[dx.obs.length - 1]?.p
  const t12 = (id: string) => { const s = get(id); if (!s || !last) return undefined; const i = s.obs.findIndex(o => o.p === last); return i >= 11 ? s.obs.slice(i - 11, i + 1).reduce((a, o) => a + o.v, 0) : undefined }
  const parts = secs.map(s => ({ name: s!.splitLabel ?? s!.title, value: t12(s!.id) ?? 0 })).filter(p => p.value > 0)
  const total12 = t12(`dosm.trade.${flow}.overall`)
  const L = (key: string, label: string, series?: ReturnType<typeof get>) => ({ key, label, series })
  return (
    <Page title="International Trade" kicker="Exports, imports and dependency">
      <Callout title="Two different trade bases">DOSM figures (monthly, ringgit) are <b>merchandise trade on a customs basis</b>. World Bank figures (annual, US$) cover goods <i>and services</i> on a national-accounts / balance-of-payments basis. They are not interchangeable. Derived series are computed from published levels.</Callout>
      <h2 className="serif text-[16px] font-semibold text-navy">Merchandise trade — monthly (DOSM, RM)</h2>
      {!dx ? <Awaiting what="Monthly merchandise trade" source="DOSM External Trade Statistics" how="Run `npm run ingest`." /> : <>
      <Grid cols={2}>
        <Panel title="Exports vs imports" series={[dx, dm]} timeframe>{from => <TimeChart from={from || new Date().getFullYear() - 10} unit="RM" lines={[L('x', 'Exports', dx), L('m', 'Imports', dm)]} />}</Panel>
        <Panel title="Trade balance and total trade (derived)" series={[dbal, dtot]} timeframe note="Positive balance = surplus.">{from => <TimeChart from={from || new Date().getFullYear() - 10} unit="RM" zero lines={[L('b', 'Trade balance', dbal), L('t', 'Total trade', dtot)]} />}</Panel>
        <Panel title="Export and import growth, y/y (derived from monthly levels)" series={[yoyOf(dx), yoyOf(dm)]} timeframe>{from => <TimeChart from={from || new Date().getFullYear() - 8} zero lines={[L('x', 'Exports y/y %', yoyOf(dx)), L('m', 'Imports y/y %', yoyOf(dm))]} />}</Panel>
        <Panel title={`Product category contribution — ${flow} (SITC 1-digit)`} subtitle={`Trailing 12 months to ${last}`} series={secs as never[]}
          right={<Select label="Flow" value={flow} onChange={setFlow} options={[{ v: 'exports', l: 'Exports' }, { v: 'imports', l: 'Imports' }]} />}
          note={<>Total {flow}, trailing 12 months: RM {fmt(total12, 'RM')}. SITC section 7 (machinery &amp; transport equipment) contains electrical &amp; electronics; E&amp;E, LNG and palm-oil detail need SITC 2-digit or MATRADE data (awaiting). Section 4 includes palm oil; section 3 includes petroleum products and LNG.</>}>
          {parts.length ? <Donut parts={parts} height={260} /> : null}</Panel>
      </Grid></>}
      <h2 className="serif pt-2 text-[16px] font-semibold text-navy">Annual goods &amp; services and openness (World Bank, US$ / % of GDP)</h2>
      <Grid cols={2}>
        <Panel title="Exports vs imports (goods & services)" series={[x, m]} timeframe>{from => <TimeChart from={from} unit="US$" lines={[L('x', 'Exports', x), L('m', 'Imports', m)]} />}</Panel>
        <Panel title="Balance and total trade (derived)" series={[bal, tot]} timeframe>{from => <TimeChart from={from} unit="US$" zero lines={[L('b', 'Trade balance', bal), L('t', 'Total trade', tot)]} />}</Panel>
        <Panel title="Export and import growth" subtitle="Volume growth (constant prices) as published; nominal growth derived" series={[wb('NE.EXP.GNFS.KD.ZG'), wb('NE.IMP.GNFS.KD.ZG'), growthOf(x)]} timeframe>{from => <TimeChart from={from} zero lines={[L('xv', 'Export volume growth', wb('NE.EXP.GNFS.KD.ZG')), L('mv', 'Import volume growth', wb('NE.IMP.GNFS.KD.ZG')), L('xn', 'Nominal export growth (derived)', growthOf(x))]} />}</Panel>
        <Panel title="Trade openness (% of GDP)" series={[wb('NE.TRD.GNFS.ZS'), wb('NE.EXP.GNFS.ZS'), wb('NE.IMP.GNFS.ZS'), wb('BN.CAB.XOKA.GD.ZS')]} timeframe>{from => <TimeChart from={from} lines={[L('t', 'Trade-to-GDP', wb('NE.TRD.GNFS.ZS')), L('x', 'Exports', wb('NE.EXP.GNFS.ZS')), L('m', 'Imports', wb('NE.IMP.GNFS.ZS')), L('c', 'Current account', wb('BN.CAB.XOKA.GD.ZS'))]} />}</Panel>
      </Grid>
      <ComparePanel defaultCode="NE.TRD.GNFS.ZS" title="Trade openness: Malaysia vs peers (select indicator)" />
      <h2 className="serif pt-2 text-[16px] font-semibold text-navy">Partners and dependency</h2>
      <Panel title="Trade dependency analysis" subtitle="Exposure by partner country (China, US, ASEAN, EU, Japan, Korea, India, others)">
        <Awaiting what={`Partner breakdown (${PARTNERS.join(', ')}): top-partner ranking, export-destination and import-origin distribution, concentration (HHI) and top-3 share. By-industry exposure is partly available above (SITC sections).`} source="DOSM External Trade Statistics by country; MATRADE" how="No partner-level dataset has been identified in the OpenDOSM catalogue under the ids tried. Import monthly partner tables as CSV (data/imports/trade_partners_template.csv; `group_column`: partner) and register them in pipeline/sources.json." />
      </Panel>
    </Page>
  )
}
