import { useState } from 'react'
import { useData } from '../lib/data'
import { fmtDate, fmtPeriod } from '../lib/format'
import { Awaiting, Badge, FilterChips } from './ui'

/** Official headlines: publisher, date and link. The text of a release is never copied. */
export function Releases({ limit = 8 }: { limit?: number }) {
  const { feeds, loading } = useData()
  const [who, setWho] = useState('All'); const [more, setMore] = useState(false)
  if (!feeds) return loading ? <div className="text-muted">Loading releases…</div> : <Awaiting compact what="Official releases" source="DOSM, MOF, BNM and MITI" />
  const by = new Map(feeds.feeds.map(f => [f.id, f]))
  const live = feeds.feeds.filter(f => f.status !== 'awaiting')
  const missing = feeds.feeds.filter(f => f.status === 'awaiting')
  const pubs = [...new Set(feeds.feeds.map(f => f.publisher))]
  const items = feeds.items.filter(i => who === 'All' || by.get(i.feed)?.publisher === who)
  const gone = missing.filter(f => f.publisher === who)
  return <>
    <FilterChips value={who} onChange={v => { setWho(v); setMore(false) }} options={['All', ...pubs]} />
    {gone.length > 0 && !items.length ? <div className="mt-2.5">{gone.map(f => <Awaiting key={f.id} compact what={`${f.name} releases`} source={f.homepage} how={f.reason} />)}</div> : <>
      <ul className="mt-1.5">{items.slice(0, more ? 60 : limit).map(i => { const f = by.get(i.feed)!; return (
        <li key={i.url} className="grid grid-cols-[1fr_auto] gap-x-3 border-b border-line-2 py-1.5 last:border-0">
          <a className="text-[13px] leading-snug text-navy underline-offset-2 visited:text-[#5b4a78] hover:underline" lang={f.language} href={i.url} target="_blank" rel="noreferrer">{i.title}</a>
          <span className="num pt-px text-right text-[11.5px] text-muted">{fmtPeriod(i.date)}</span>
          <span className="text-[11.5px] text-muted">{f.publisher}{f.language === 'ms' && ', in Malay'}</span>
        </li>) })}</ul>
      {items.length > limit && <button className="link mt-1 text-[12px]" aria-expanded={more} onClick={() => setMore(m => !m)}>{more ? 'Show fewer' : `Show all ${Math.min(items.length, 60)}`}</button>}
    </>}
    <div className="mt-2 border-t border-line-2 pt-2 text-[11px] leading-relaxed text-muted">
      {live.map(f => <div key={f.id}>Source: <a className="link" href={f.homepage} target="_blank" rel="noreferrer">{f.name}</a> ({f.kind === 'rss' ? 'RSS feed' : 'official release list; DOSM has no RSS feed'}), retrieved {fmtDate(f.fetchedAt)}{f.status === 'stale' && '. The last refresh failed, so newer releases may be missing'}.</div>)}
      {missing.length > 0 && <div><Badge kind="awaiting">Awaiting integration</Badge> {missing.map(f => f.publisher).join(' and ')}: neither site let the ingest server read it.</div>}
    </div>
  </>
}
