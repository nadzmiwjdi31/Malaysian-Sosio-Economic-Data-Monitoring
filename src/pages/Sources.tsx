import { useData } from '../lib/data'
import { limitations, sourceRegistry } from '../content/sources'
import { Badge, Callout, Grid, Page, Panel } from '../components/ui'
import { downloadCsv } from '../lib/export'
import { fmtDate } from '../lib/format'

const STATUS = { connected: ['actual', 'Connected'], 'configured-unverified': ['estimate', 'Configured, unverified'], manual: ['derived', 'Manual / registry'], awaiting: ['awaiting', 'Awaiting integration'] } as const
export default function Sources() {
  const { all, manifest } = useData()
  return (
    <Page title="Data Sources & Methodology" kicker="Provenance, limitations and update process">
      <Callout title="Data integrity rules">Every series carries its source, direct link, latest period, source-update date, retrieval date and status (<Badge kind="actual" /> <Badge kind="estimate" /> <Badge kind="projected" />). Missing values stay missing. Nothing is interpolated, simulated or invented. Nominal vs real and annual vs y/y vs q/q bases are stated per series.</Callout>
      <Panel title="Source registry"><div className="overflow-auto"><table className="w-full text-[12px]"><thead><tr className="border-b border-navy text-left"><th className="py-1">Source</th><th>Provides</th><th>Status</th><th>Integration route</th></tr></thead><tbody>
        {sourceRegistry.map(s => <tr key={s.id} className="border-b border-line align-top"><td className="py-1 pr-2"><a className="link" href={s.url} target="_blank" rel="noreferrer">{s.name}</a><div className="text-[10.5px] text-muted">{s.group}</div></td><td className="pr-2">{s.provides}</td><td className="pr-2"><Badge kind={STATUS[s.status][0]}>{STATUS[s.status][1]}</Badge></td><td>{s.how}</td></tr>)}</tbody></table></div></Panel>
      <Grid cols={2}>
        <Panel title="Methodology and data limitations"><ul className="list-disc space-y-1 pl-4 text-[12.5px]">{limitations.map(l => <li key={l}>{l}</li>)}</ul></Panel>
        <Panel title="How data are updated"><ol className="list-decimal space-y-1 pl-4 text-[12.5px]">
          <li><b>API sources</b> — <code>npm run ingest</code> runs <code>pipeline/ingest.py</code>: fetch → validate (period format, numeric, duplicates, source URL) → write <code>public/data/*.json</code> + manifest. Schedule via cron/CI.</li>
          <li><b>Downloadable CSV/Excel</b> — drop the file in <code>data/imports/</code>, add an entry to <code>pipeline/sources.json → files</code> (columns, unit, source URL, publication date).</li>
          <li><b>Manually verified publications</b> — add <code>data/manual/*.json</code>; records without <code>verified_by</code>, <code>verified_on</code>, <code>citation</code> and a source URL are rejected.</li>
          <li><b>Registries</b> (agreements, strategies, researchers) — edit <code>src/content/*.ts</code>; each record carries a “verify” note until confirmed.</li>
          <li><b>Official releases</b> — <code>pipeline/connectors/feeds.py</code> reads the feeds listed in <code>pipeline/sources.json → feeds</code> and keeps headline, date and link in <code>public/data/feeds.json</code>.</li>
          <li>One failing source never overwrites another’s previously published data; logs go to <code>pipeline/logs/</code>.</li>
          <li>Database: <code>sql/schema.sql</code> provides a PostgreSQL/Supabase schema for the same record shape.</li></ol>
          <div className="mt-2 text-[12px] text-muted">Last ingest: {fmtDate(manifest?.generatedAt)} · {all.length} series loaded</div></Panel>
      </Grid>
      <Panel title={`Ingested series catalogue (${all.length})`} right={all.length ? <button className="ctl" onClick={() => downloadCsv('mesid-all-series', all)}>Download all (CSV)</button> : null}>
        {all.length ? <div className="max-h-[420px] overflow-auto"><table className="w-full text-[11.5px]"><thead className="sticky top-0 bg-white"><tr className="border-b border-navy text-left"><th className="py-1">Series</th><th>Country</th><th>Unit</th><th>Basis</th><th>Latest</th><th>Status</th><th>Source updated</th><th>Link</th></tr></thead><tbody>
          {all.map(s => { const l = s.obs[s.obs.length - 1]; return <tr key={s.id} className="border-b border-line"><td className="py-0.5">{s.title}</td><td>{s.country}</td><td>{s.unit}</td><td>{s.measure}; {s.changeBasis}</td><td className="num">{l?.p}</td><td><Badge kind={l?.s ?? s.status} /></td><td>{fmtDate(s.sourceUpdated)}</td><td><a className="link" href={s.source.url} target="_blank" rel="noreferrer">source</a></td></tr> })}</tbody></table></div>
          : <div className="text-muted">No series ingested yet.</div>}
      </Panel>
    </Page>
  )
}
