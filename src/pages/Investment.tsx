import { useData } from '../lib/data'
import { Awaiting, Callout, Grid, Page, Panel } from '../components/ui'
import { TimeChart } from '../components/charts'
import { ComparePanel } from '../components/Compare'

const STRATEGIC = ['Semiconductors', 'Electrical & electronics', 'Data centres', 'Renewable energy', 'Artificial intelligence', 'Digital economy', 'Aerospace', 'Medical devices', 'Advanced manufacturing']
export default function Investment() {
  const { wb } = useData()
  return (
    <Page title="Investment & Industry" kicker="Capital formation and industrial development">
      <Callout title="Approved vs realised investment">
        <b>Approved</b> investment (e.g. MIDA approvals) records <i>commitments</i> by investors: projects may be delayed, scaled down or cancelled, and approvals span multi-year implementation. <b>Realised</b> investment is actual capital deployed, as captured in balance-of-payments FDI flows or national-accounts capital formation. The two should never be added or compared as if equivalent. Only realised measures are shown below; approval data await MIDA integration.
      </Callout>
      <Grid cols={2}>
        <Panel title="FDI net inflows (realised, balance of payments)" series={[wb('BX.KLT.DINV.CD.WD')]} timeframe>{from => <TimeChart from={from} kind="bar" unit="US$" zero lines={[{ key: 'f', label: 'FDI net inflows (US$)', series: wb('BX.KLT.DINV.CD.WD') }]} />}</Panel>
        <Panel title="FDI and capital formation (% of GDP)" series={[wb('BX.KLT.DINV.WD.GD.ZS'), wb('NE.GDI.FTOT.ZS'), wb('NE.GDI.TOTL.ZS')]} timeframe>{from => <TimeChart from={from} lines={[{ key: 'f', label: 'FDI net inflows', series: wb('BX.KLT.DINV.WD.GD.ZS') }, { key: 'g', label: 'Gross fixed capital formation', series: wb('NE.GDI.FTOT.ZS') }, { key: 'c', label: 'Gross capital formation', series: wb('NE.GDI.TOTL.ZS') }]} />}</Panel>
      </Grid>
      <ComparePanel defaultCode="BX.KLT.DINV.WD.GD.ZS" title="FDI inflows: Malaysia vs peers (e.g. Vietnam)" />
      <Grid cols={2}>
        <Awaiting what="Approved investments: DDI vs FDI, manufacturing vs services, by country of origin and by industry" source="MIDA Malaysia Investment Performance Report" how="Transcribe via data/manual/*.json (verifier + citation required) or CSV import." />
        <Awaiting what="Realised investment by sector (where available)" source="DOSM — Gross fixed capital formation / BoP direct investment by industry" />
      </Grid>
      <Panel title="Strategic industries tracker" subtitle="Each tile activates when its series is ingested">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{STRATEGIC.map(s => <div key={s} className="border border-dashed border-stone-400 bg-stone-50 p-2"><div className="font-medium text-ink">{s}</div><div className="text-[11.5px] text-muted">Awaiting integration — MIDA / MITI / DOSM sector series</div></div>)}</div>
      </Panel>
    </Page>
  )
}
