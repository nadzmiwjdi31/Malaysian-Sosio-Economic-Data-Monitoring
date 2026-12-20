import { useState } from 'react'
import { useData } from '../lib/data'
import { risks } from '../content/outlook'
import { Awaiting, Callout, Page, Panel } from '../components/ui'
import { latest } from '../lib/stats'
import { show } from '../lib/format'

export default function Geo() {
  const { wb } = useData(); const [open, setOpen] = useState<string | null>('us-china')
  return (
    <Page title="Geopolitical & External Risk Monitor" kicker="External exposures">
      <Callout title="What this page does and does not contain">Each card gives structural background and transmission channels to Malaysia, together with live indicators from ingested data. Dated “what happened” events must be added with a source link to the event log (data/manual/events.json); none are shown until entered, so nothing here is presented as breaking news.</Callout>
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-2">{risks.map(r => (
          <section key={r.id} className="border border-line bg-white">
            <button className="w-full p-3 text-left font-semibold text-navy" onClick={() => setOpen(open === r.id ? null : r.id)}>{r.title}<span className="float-right text-muted">{open === r.id ? '−' : '+'}</span></button>
            {open === r.id && <div className="space-y-1.5 border-t border-line bg-paper p-3 text-[12.5px]">
              <div><b>Background:</b> {r.background}</div><div><b>Why it matters:</b> {r.why}</div><div><b>Potential impact on Malaysia:</b> {r.impact}</div>
              <div><b>Sectors:</b> {r.sectors.join(', ')}</div><div><b>Opportunities:</b> {r.opportunities}</div><div><b>Vulnerabilities:</b> {r.vulnerabilities}</div>
              <div><b>Latest developments:</b> <span className="text-muted">awaiting editorial event log</span></div>
              {r.indicators.length > 0 && <div><b>Related indicators:</b>{r.indicators.map(i => { const s = wb(i.code), l = latest(s); return <div key={i.code} className="flex justify-between border-b border-line"><span>{i.label}</span><span className="num">{s && l ? <>{show(s, l.v)} ({l.p}) · <a className="text-accent underline" href={s.source.url} target="_blank" rel="noreferrer">source</a></> : 'awaiting'}</span></div> })}</div>}
            </div>}
          </section>))}</div>
        <Panel title="News & research feed">
          <Awaiting what="Live feed from reputable sources" source="Priority: Reuters, Bloomberg, Financial Times, Nikkei Asia; official releases (BNM, DOSM, MITI, MOF); institutional research" how="Commercial outlets restrict redistribution and require licensed API access. Official-release RSS/Atom feeds can be added to pipeline/sources.json (feeds). Headlines are shown only with publisher, timestamp and link." />
        </Panel>
      </div>
    </Page>
  )
}
