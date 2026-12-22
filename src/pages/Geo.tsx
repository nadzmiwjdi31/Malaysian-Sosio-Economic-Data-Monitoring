import { useState } from 'react'
import { useData } from '../lib/data'
import { risks } from '../content/outlook'
import { Releases } from '../components/Releases'
import { Icon } from '../components/icons'
import { Callout, Page, Panel } from '../components/ui'
import { latest } from '../lib/stats'
import { fmtPeriod, show } from '../lib/format'

export default function Geo() {
  const { wb } = useData(); const [open, setOpen] = useState<string | null>('us-china')
  return (
    <Page title="Geopolitical & External Risk Monitor" kicker="External exposures">
      <Callout title="What this page does and does not contain">Each card gives structural background and transmission channels to Malaysia, together with live indicators from ingested data. Dated “what happened” events must be added with a source link to the event log (data/manual/events.json); none are shown until entered, so nothing here is presented as breaking news. The release list beside it is separate: it carries official headlines, not an assessment.</Callout>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <div className="space-y-2">{risks.map(r => (
          <section key={r.id} className="border border-line bg-white">
            <button aria-expanded={open === r.id} className="flex w-full items-center justify-between gap-3 p-3 text-left font-semibold text-navy hover:bg-paper" onClick={() => setOpen(open === r.id ? null : r.id)}>{r.title}<Icon name="chevron" className={`text-muted ${open === r.id ? 'rotate-180' : ''}`} /></button>
            {open === r.id && <div className="space-y-1.5 border-t border-line p-3 *:max-w-[85ch] text-[12.5px]">
              <div><b>Background:</b> {r.background}</div><div><b>Why it matters:</b> {r.why}</div><div><b>Potential impact on Malaysia:</b> {r.impact}</div>
              <div><b>Sectors:</b> {r.sectors.join(', ')}</div><div><b>Opportunities:</b> {r.opportunities}</div><div><b>Vulnerabilities:</b> {r.vulnerabilities}</div>
              <div><b>Latest developments:</b> <span className="text-muted">awaiting editorial event log</span></div>
              {r.indicators.length > 0 && <div><b>Related indicators:</b>{r.indicators.map(i => { const s = wb(i.code), l = latest(s); return <div key={i.code} className="flex justify-between border-b border-line"><span>{i.label}</span><span className="num">{s && l ? <>{show(s, l.v)} ({fmtPeriod(l.p)}), <a className="link" href={s.source.url} target="_blank" rel="noreferrer">source</a></> : 'awaiting'}</span></div> })}</div>}
            </div>}
          </section>))}</div>
        <Panel title="Official releases" subtitle="Headlines from Malaysian institutions; each links to the original" className="self-start">
          <Releases limit={12} />
          <p className="mt-2 text-[12px] text-muted">Commercial news (Reuters, Bloomberg, Financial Times, Nikkei Asia) needs licensed access and is awaiting integration.</p>
        </Panel>
      </div>
    </Page>
  )
}
