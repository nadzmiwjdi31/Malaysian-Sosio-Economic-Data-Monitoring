import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { Awaiting, Callout, Grid, Page, Panel, Select } from '../components/ui'
import { Scatter_, TimeChart } from '../components/charts'
import { pearson } from '../lib/stats'
import type { Series } from '../lib/types'

export default function MonFis() {
  const { wb, pick } = useData()
  const opts: Record<string, Series | undefined> = { 'Real GDP growth (%)': wb('NY.GDP.MKTP.KD.ZG'), 'Inflation (%)': wb('FP.CPI.TOTL.ZG'), 'Lending rate (%)': wb('FR.INR.LEND'), 'MYR per US$': wb('PA.NUS.FCRF'), 'Real interest rate (%)': wb('FR.INR.RINR') }
  const keys = Object.keys(opts)
  const [xk, setX] = useState(keys[2]); const [yk, setY] = useState(keys[1]); const [lag, setLag] = useState(0)
  const rel = useMemo(() => {
    const xs = opts[xk], ys = opts[yk]; if (!xs || !ys) return undefined
    const ym = new Map(ys.obs.map(o => [o.p, o.v])); const pts = xs.obs.map(o => ({ x: o.v, y: ym.get(String(+o.p + lag)), p: o.p })).filter(p => p.y !== undefined) as { x: number; y: number; p: string }[]
    return { pts, r: pearson(pts.map(p => p.x), pts.map(p => p.y)) }
  }, [xk, yk, lag, wb]) // eslint-disable-line
  const L = (key: string, label: string, series?: Series) => ({ key, label, series })
  return (
    <Page title="Monetary & Fiscal" kicker="Financial conditions and the government's fiscal position">
      <h2 className="serif text-[16px] font-semibold text-navy">Monetary and financial conditions</h2>
      <Grid cols={2}>
        <Awaiting what="BNM Overnight Policy Rate (OPR) decision history; MYR/SGD and MYR/CNY; government bond yields (MGS); household debt; banking-sector indicators" source="Bank Negara Malaysia (Open API / Monthly Statistical Bulletin)" how="The BNM API returned a Cloudflare challenge to the ingest host, so it was not used. Import BNM series as CSV (data/imports/) or run ingest from an allowed host." />
        <Panel title="Exchange rate: MYR per US$ (annual average)" series={[wb('PA.NUS.FCRF')]} timeframe note="Daily and cross rates (SGD, CNY) await BNM integration.">{from => <TimeChart from={from} lines={[L('fx', 'MYR per US$', wb('PA.NUS.FCRF'))]} />}</Panel>
        <Panel title="Inflation: headline CPI (DOSM, monthly)" subtitle="y/y compares with the same month a year earlier; m/m with the previous month" series={[pick('dosm.cpi.yoy'), pick('dosm.cpi.mom')]} timeframe>{from => <TimeChart from={from || new Date().getFullYear() - 10} zero lines={[L('y', 'y/y %', pick('dosm.cpi.yoy')), L('m', 'm/m %', pick('dosm.cpi.mom'))]} />}</Panel>
        <Panel title="Interest rates and inflation (annual)" series={[wb('FR.INR.LEND'), wb('FR.INR.RINR'), wb('FP.CPI.TOTL.ZG')]} timeframe>{from => <TimeChart from={from} zero lines={[L('l', 'Lending rate', wb('FR.INR.LEND')), L('r', 'Real interest rate', wb('FR.INR.RINR')), L('i', 'Inflation', wb('FP.CPI.TOTL.ZG'))]} />}</Panel>
        <Panel title="Credit, money and reserves" subtitle="% of GDP (reserves in US$ shown separately below)" series={[wb('FS.AST.PRVT.GD.ZS'), wb('FM.LBL.BMNY.GD.ZS'), wb('FI.RES.TOTL.CD')]} timeframe>{from => <TimeChart from={from} lines={[L('c', 'Domestic credit to private sector', wb('FS.AST.PRVT.GD.ZS')), L('b', 'Broad money', wb('FM.LBL.BMNY.GD.ZS'))]} />}</Panel>
        <Panel title="Foreign exchange reserves" series={[wb('FI.RES.TOTL.CD')]} timeframe>{from => <TimeChart from={from} unit="US$" kind="area" lines={[L('r', 'Total reserves incl. gold', wb('FI.RES.TOTL.CD'))]} />}</Panel>
      </Grid>
      <Panel title="Relationship explorer" subtitle="Choose two annual series and a lead/lag. Descriptive only." series={Object.values(opts)}
        right={<><Select label="X" value={xk} onChange={setX} options={keys.map(k => ({ v: k, l: k }))} /><Select label="Y" value={yk} onChange={setY} options={keys.map(k => ({ v: k, l: k }))} /><Select label="Y lag (yrs)" value={lag} onChange={setLag} options={[0, 1, 2].map(n => ({ v: n, l: String(n) }))} /></>}
        note={<><b>Correlation is not causation.</b> Co-movement may reflect common drivers, reverse causation, policy responses, or coincidence; annual data give few observations and structural breaks (e.g. 1997–98, 2008–09, 2020) can dominate. {rel?.r !== undefined && <span className="num">Pearson r = {rel.r.toFixed(2)} over n = {rel.pts.length} (no significance test is implied).</span>}</>}>
        {rel && rel.pts.length > 3 ? <Scatter_ pts={rel.pts} xLabel={xk} yLabel={`${yk}${lag ? ` (+${lag}y)` : ''}`} /> : <Awaiting compact what="Not enough overlapping observations for the selected pair" source="World Bank WDI" />}
      </Panel>
      <h2 className="serif pt-2 text-[16px] font-semibold text-navy">Government fiscal position</h2>
      <Callout tone="warn" title="Definitions">World Bank figures describe the <b>central government</b> and may differ from MOF’s federal-government accounts (basis, coverage, classification). MOF Budget/Fiscal Outlook documents are the primary source and await manual or CSV integration.</Callout>
      <Grid cols={2}>
        <Panel title="Revenue, expense and balance (% of GDP)" series={[wb('GC.REV.XGRT.GD.ZS'), wb('GC.XPN.TOTL.GD.ZS'), wb('GC.NLD.TOTL.GD.ZS')]} timeframe>{from => <TimeChart from={from} zero lines={[L('r', 'Revenue excl. grants', wb('GC.REV.XGRT.GD.ZS')), L('e', 'Expense', wb('GC.XPN.TOTL.GD.ZS')), L('b', 'Net lending / (borrowing)', wb('GC.NLD.TOTL.GD.ZS'))]} />}</Panel>
        <Panel title="Government debt (% of GDP)" series={[wb('GC.DOD.TOTL.GD.ZS')]} timeframe note="Statutory ceilings and fiscal targets (e.g. in the Fiscal Responsibility Act) await MOF integration; no target lines are drawn until sourced.">{from => <TimeChart from={from} kind="area" lines={[L('d', 'Central government debt', wb('GC.DOD.TOTL.GD.ZS'))]} />}</Panel>
        <Panel title="Tax revenue and spending composition" subtitle="Tax revenue % of GDP; interest and subsidies/transfers as % of expense" series={[wb('GC.TAX.TOTL.GD.ZS'), wb('GC.XPN.INTP.ZS'), wb('GC.XPN.TRFT.ZS')]} timeframe>{from => <TimeChart from={from} lines={[L('t', 'Tax revenue (% GDP)', wb('GC.TAX.TOTL.GD.ZS')), L('i', 'Interest payments (% expense)', wb('GC.XPN.INTP.ZS')), L('s', 'Subsidies & transfers (% expense)', wb('GC.XPN.TRFT.ZS'))]} />}</Panel>
        <Awaiting what="Revenue breakdown (corporate income tax, individual income tax, SST), expenditure breakdown, debt-service cost, subsidy expenditure in RM, outturn vs budget targets" source="Ministry of Finance Malaysia — Fiscal Outlook & Federal Government Revenue Estimates; Economic Outlook" how="Transcribe through data/manual/*.json with verifier and citation." />
      </Grid>
    </Page>
  )
}
