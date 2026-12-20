import { useMemo, useState } from 'react'
import { agreements, type Agreement } from '../content/agreements'
import { Badge, Callout, FilterChips, Page, Select } from '../components/ui'
import { downloadText } from '../lib/export'

const row = (k: string, v: React.ReactNode) => <div className="grid grid-cols-[150px_1fr] gap-2 border-t border-line py-1"><div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{k}</div><div>{v}</div></div>
export default function Agreements() {
  const [cat, setCat] = useState('All'); const [status, setStatus] = useState('All'); const [country, setCountry] = useState('All'); const [sector, setSector] = useState('All'); const [open, setOpen] = useState<string | null>(null)
  const countries = useMemo(() => ['All', ...[...new Set(agreements.flatMap(a => a.parties))].filter(p => p !== 'Malaysia').sort()], [])
  const sectors = useMemo(() => ['All', ...[...new Set(agreements.flatMap(a => a.sectors))].sort()], [])
  const rows = agreements.filter(a => (cat === 'All' || a.category === cat) && (status === 'All' || a.status === status) && (country === 'All' || a.parties.includes(country)) && (sector === 'All' || a.sectors.includes(sector)))
  const tone = (a: Agreement) => a.status === 'In force' ? 'actual' : a.status === 'Status to verify' ? 'awaiting' : 'estimate'
  return (
    <Page title="Trade & Strategic Relations" kicker="Registry of trade agreements and economic partnerships">
      <Callout tone="warn" title="Legal status is not assumed">Only agreements whose entry into force is recorded here as <b>In force</b> are so labelled; anything unconfirmed is shown as <b>Status to verify</b>, and each record carries a “To verify” note. Dates are editorial drafts to be checked against the MITI FTA portal and WTO RTA database; empty dates are intentionally left blank rather than guessed.</Callout>
      <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-2">
        <FilterChips value={cat as never} onChange={setCat} options={['All', 'Multilateral & regional', 'Bilateral', 'Under negotiation / other']} />
        <Select label="Status" value={status} onChange={setStatus} options={['All', 'In force', 'Superseded / consolidated', 'Signed — not yet in force', 'Under negotiation', 'Status to verify'].map(v => ({ v, l: v }))} />
        <Select label="Country / party" value={country} onChange={setCountry} options={countries.map(v => ({ v, l: v }))} />
        <Select label="Sector" value={sector} onChange={setSector} options={sectors.map(v => ({ v, l: v }))} />
        <button className="ml-auto border border-line px-2 py-0.5 text-[11.5px] text-muted hover:border-accent" onClick={() => downloadText('mesid-agreements.csv', ['name,category,status,signed,effective,parties,source', ...rows.map(a => [a.name, a.category, a.status, a.signed ?? '', a.effective ?? '', a.parties.join('; '), a.sources.map(s => s.url).join(' ')].map(x => `"${x}"`).join(','))].join('\n'))}>Export CSV</button>
      </div>
      <div className="text-[12px] text-muted">{rows.length} of {agreements.length} records</div>
      <div className="border border-line bg-white">
        {rows.map(a => (
          <div key={a.id} className="border-b border-line last:border-0">
            <button className="grid w-full grid-cols-[1fr_auto] gap-2 p-2 text-left hover:bg-paper md:grid-cols-[2fr_1fr_110px_110px_150px]" onClick={() => setOpen(open === a.id ? null : a.id)}>
              <div><div className="font-semibold text-navy">{a.name}</div><div className="text-[11.5px] text-muted">{a.category}</div></div>
              <div className="hidden text-[12px] text-muted md:block">{a.parties.length > 4 ? `${a.parties.length} parties` : a.parties.join(', ')}</div>
              <div className="num hidden text-[12px] md:block">Signed {a.signed ?? '—'}</div><div className="num hidden text-[12px] md:block">Effective {a.effective ?? '—'}</div>
              <div><Badge kind={tone(a)}>{a.status}</Badge></div>
            </button>
            {open === a.id && <div className="space-y-0 bg-paper p-3 text-[12.5px]">
              {row('Official name', a.name)}{row('Parties', a.parties.join(', '))}{row('Year signed', a.signed ?? 'Not yet verified')}{row('Effective date', a.effective ?? 'Not yet verified')}{row('Status', a.status)}
              {row('Main objectives', a.objectives)}{row('Important provisions', a.provisions)}{row('Sectors affected', a.sectors.join(', ') || '—')}{row('Potential benefits', a.benefits)}{row('Potential risks', a.risks)}
              {row('Official sources', a.sources.map(s => <div key={s.url}><a className="text-accent underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></div>))}
              {row('To verify', <span className="text-warn">{a.verify}</span>)}
            </div>}
          </div>))}
      </div>
    </Page>
  )
}
