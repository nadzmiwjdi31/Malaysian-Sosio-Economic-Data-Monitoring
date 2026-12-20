import { useState } from 'react'
import { strategies } from '../content/strategies'
import { Badge, Callout, FilterChips, Page, Select } from '../components/ui'

const row = (k: string, v: React.ReactNode) => <div className="grid grid-cols-[150px_1fr] gap-2 border-t border-line py-1"><div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{k}</div><div>{v}</div></div>
export default function Strategies() {
  const [status, setStatus] = useState('All'); const [sector, setSector] = useState('All'); const [open, setOpen] = useState<string | null>('nimp')
  const sectors = ['All', ...[...new Set(strategies.flatMap(s => s.sectors))].sort()]
  const rows = strategies.filter(s => (status === 'All' || s.status === status) && (sector === 'All' || s.sectors.includes(sector)))
  return (
    <Page title="National Strategies & Frameworks" kicker="Policy architecture">
      <Callout tone="warn" title="Targets are not invented">Quantified targets appear only once transcribed from the official document. Where a record says “to be transcribed”, the target figure has deliberately been left out.</Callout>
      <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-2">
        <FilterChips value={status as never} onChange={setStatus} options={['All', 'Active — implementation', 'Active — successor plan in effect', 'Completed / superseded', 'Status to verify']} />
        <Select label="Sector" value={sector} onChange={setSector} options={sectors.map(v => ({ v, l: v }))} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">{rows.map(s => (
        <section key={s.id} className="border border-line bg-white">
          <button className="flex w-full items-start justify-between gap-2 p-3 text-left" onClick={() => setOpen(open === s.id ? null : s.id)}>
            <div><div className="font-semibold text-navy">{s.name}</div><div className="text-[11.5px] text-muted">{s.owner} · {s.period}</div></div>
            <Badge kind={s.status.startsWith('Active') ? 'actual' : s.status.startsWith('Completed') ? 'derived' : 'awaiting'}>{s.status}</Badge>
          </button>
          {open === s.id && <div className="bg-paper p-3 text-[12.5px]">
            {row('Intends to achieve', s.intends)}{row('Why introduced', s.why)}{row('Main targets', <ul className="list-disc pl-4">{s.targets.map(t => <li key={t}>{t}</li>)}</ul>)}{row('Timeline', s.period)}{row('Responsible', s.owner)}{row('Status', s.status)}
            {row('Economic implications', s.implications)}{row('Key challenges', s.challenges)}{row('Sources', s.sources.map(x => <div key={x.url}><a className="text-accent underline" href={x.url} target="_blank" rel="noreferrer">{x.label}</a></div>))}{row('To verify', <span className="text-warn">{s.verify}</span>)}
          </div>}
        </section>))}</div>
    </Page>
  )
}
