import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ComponentType } from 'react'
import { NAV, NAV_GROUPS, type PageKey } from './lib/nav'
import { useData } from './lib/data'
import { useWatch } from './lib/watch'
import { fmtDate, fmtPeriod, show } from './lib/format'
import { latest } from './lib/stats'
import { agreements } from './content/agreements'
import { strategies } from './content/strategies'
import { Icon } from './components/icons'
import { Assistant } from './components/Assistant'
const Overview = lazy(() => import('./pages/Overview'))
const Macro = lazy(() => import('./pages/Macro'))
const Trade = lazy(() => import('./pages/Trade'))
const Investment = lazy(() => import('./pages/Investment'))
const MonFis = lazy(() => import('./pages/MonFis'))
const Social = lazy(() => import('./pages/Social'))
const Agreements = lazy(() => import('./pages/Agreements'))
const Strategies = lazy(() => import('./pages/Strategies'))
const Outlook = lazy(() => import('./pages/Outlook'))
const Geo = lazy(() => import('./pages/Geo'))
const Sources = lazy(() => import('./pages/Sources'))

const PAGES: Record<PageKey, ComponentType> = { overview: Overview, macro: Macro, trade: Trade, investment: Investment, monfis: MonFis, social: Social, agreements: Agreements, strategies: Strategies, outlook: Outlook, geo: Geo, sources: Sources }
const getHash = (): PageKey => (NAV.find(n => n[0] === location.hash.slice(1))?.[0] ?? 'overview')
export const go = (k: PageKey) => { location.hash = k }

function MalaysiaFlag() {
  return <svg width="26" height="14" viewBox="0 0 28 14" aria-label="Malaysia"><rect width="28" height="14" fill="#fff" /><g fill="#b53a3a">{[0, 2, 4, 6, 8, 10, 12].map(y => <rect key={y} y={y} width="28" height="1" />)}</g><rect width="14" height="8" fill="#1d3a73" /><circle cx="5.5" cy="4" r="2.4" fill="#e3b93c" /><circle cx="6.4" cy="4" r="2" fill="#1d3a73" /></svg>
}

export default function App() {
  const [page, setPage] = useState<PageKey>(getHash())
  const [now, setNow] = useState(new Date())
  const [q, setQ] = useState(''); const [chat, setChat] = useState(false); const [wl, setWl] = useState(false); const [menu, setMenu] = useState(false)
  const { all, lastIngest, loading, get, wb, feeds } = useData(); const watch = useWatch()
  useEffect(() => { const h = () => { setPage(getHash()); setMenu(false); window.scrollTo(0, 0) }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  const Page = PAGES[page]; const closeChat = useCallback(() => setChat(false), [])
  useEffect(() => { document.title = page === 'overview' ? 'MESID — Malaysia Economic & Strategic Intelligence Dashboard' : `${NAV.find(n => n[0] === page)![1]} | MESID` }, [page])

  const results = useMemo(() => {
    const t = q.trim().toLowerCase(); if (t.length < 2) return []
    const r: { label: string; sub: string; to: PageKey; url?: string }[] = []
    all.filter(s => s.country === 'MYS' && (s.title + s.id).toLowerCase().includes(t)).slice(0, 6).forEach(s => r.push({ label: s.title, sub: s.unit, to: s.section === 'trade' ? 'trade' : s.section === 'fiscal' || s.section === 'monetary' ? 'monfis' : s.section === 'social' ? 'social' : s.section === 'investment' ? 'investment' : 'macro' }))
    agreements.filter(a => (a.name + a.short + a.parties.join()).toLowerCase().includes(t)).slice(0, 4).forEach(a => r.push({ label: a.name, sub: `Agreement, ${a.status.toLowerCase()}`, to: 'agreements' }))
    strategies.filter(s => (s.name + s.short).toLowerCase().includes(t)).slice(0, 4).forEach(s => r.push({ label: s.name, sub: 'National strategy', to: 'strategies' }))
    feeds?.items.filter(i => i.title.toLowerCase().includes(t)).slice(0, 4).forEach(i => r.push({ label: i.title, sub: `Official release, ${fmtPeriod(i.date)}`, to: 'geo', url: i.url }))
    NAV.filter(n => n[1].toLowerCase().includes(t)).forEach(n => r.push({ label: n[1], sub: 'Section', to: n[0] }))
    return r
  }, [q, all, feeds])

  const section = (k: PageKey) => NAV.find(n => n[0] === k)![1]
  const peers = useMemo(() => {
    const ss = [['China', 'CHN'], ['India', 'IND'], ['Indonesia', 'IDN'], ['Singapore', 'SGP'], ['South Korea', 'KOR'], ['Thailand', 'THA'], ['Vietnam', 'VNM']].map(([n, c]) => ({ n, s: wb('NY.GDP.MKTP.KD.ZG', c) }))
    const year = ss.map(x => latest(x.s)?.p).filter(Boolean).sort()[0]
    return { year, url: ss[0].s?.source.url, rows: ss.flatMap(x => { const o = x.s?.obs.find(v => v.p === year); return o ? [{ n: x.n, v: show(x.s, o.v, 1) }] : [] }) }
  }, [wb])
  const kl = { timeZone: 'Asia/Kuala_Lumpur' } as const
  return (
    <div className="flex min-h-full">
      <a href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }} className="absolute -top-20 left-2 z-40 bg-white px-3 py-2 text-accent focus:top-2">Skip to content</a>
      {menu && <button aria-label="Close menu" className="fixed inset-0 z-20 bg-navy/50 lg:hidden" onClick={() => setMenu(false)} />}
      <nav aria-label="Sections" className={`${menu ? 'fixed inset-y-0 left-0 z-30 block' : 'hidden'} w-60 shrink-0 bg-navy text-slate-300 lg:static lg:z-auto lg:block lg:w-[218px]`}>
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="px-4 pb-3 pt-4"><div className="flex items-center gap-2.5"><MalaysiaFlag /><b className="serif text-[20px] leading-none text-white">MESID</b></div><div className="mt-1.5 text-[11.5px] leading-snug text-slate-400">Malaysia Economic &amp; Strategic Intelligence Dashboard</div></div>
          <div className="flex-1 overflow-auto pb-3">{NAV_GROUPS.map(([g, ks]) => <div key={g || 'top'} className="pt-2.5">
            {g && <div className="px-4 pb-0.5 text-[11.5px] text-slate-400">{g}</div>}
            <ul>{ks.map(k => <li key={k}><a href={`#${k}`} onClick={() => setMenu(false)} aria-current={page === k ? 'page' : undefined} className={`block px-4 py-[5px] text-[13px] pointer-coarse:py-2.5 -outline-offset-2 ${page === k ? 'bg-[#2b4a70] font-medium text-white' : 'hover:bg-navy-2 hover:text-white'}`}>{section(k)}</a></li>)}</ul></div>)}</div>
          <div className="border-t border-white/10 px-4 py-3 text-[11.5px] leading-snug text-slate-400">Every figure comes from a cited source. Anything not yet connected reads “Awaiting integration”.</div>
        </div>
      </nav>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-line bg-white">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-5">
            <button className="icon-btn -ml-1.5 lg:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(m => !m)}><Icon name="menu" size={18} /></button>
            <div className="num text-[12px] leading-snug"><div className="font-semibold text-navy">{now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', ...kl })}, {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...kl })} <abbr title="Malaysia Time" className="no-underline">MYT</abbr></div>
              <div className="text-muted">{loading ? 'Loading data…' : lastIngest ? `Data updated ${fmtDate(lastIngest)}` : 'No data loaded'}</div></div>
            <div className="relative order-last w-full sm:order-none sm:ml-auto sm:w-72" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setQ('') }} onKeyDown={e => {
              if (e.key === 'Escape') setQ('')
              if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
              const f = [...e.currentTarget.querySelectorAll<HTMLElement>('input, [data-hit]')], i = f.indexOf(document.activeElement as HTMLElement)
              e.preventDefault(); f[Math.max(0, Math.min(f.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus() }}>
              <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search indicators, releases" aria-label="Search" className="w-full border border-line bg-paper py-1.5 pl-8 pr-2 text-[13px] placeholder:text-muted pointer-coarse:text-[16px]" />
              {q.trim().length > 1 && <ul aria-label="Search results" className="absolute left-0 right-0 top-full z-20 max-h-[70vh] overflow-auto border border-line bg-white shadow-[0_6px_20px_rgba(15,27,45,.14)]">
                {results.map((r, i) => { const cls = 'block w-full px-3 py-1.5 text-left -outline-offset-2 hover:bg-accent-soft focus:bg-accent-soft', body = <><span className="block text-[13px] leading-snug text-navy">{r.label}</span><span className="block text-[11.5px] text-muted">{r.sub}{!r.url && `, in ${section(r.to)}`}</span></>
                  return <li key={i}>{r.url ? <a data-hit className={cls} href={r.url} target="_blank" rel="noreferrer">{body}</a> : <button data-hit className={cls} onClick={() => { go(r.to); setQ('') }}>{body}</button>}</li> })}
                {!results.length && <li className="px-3 py-2 text-[12.5px] text-muted">Nothing matches “{q.trim()}”. Try “exports”, “RCEP” or “poverty”.</li>}</ul>}
            </div>
            <div className="relative ml-auto sm:ml-0" onKeyDown={e => e.key === 'Escape' && setWl(false)}>
              <button aria-expanded={wl} aria-label={`Watchlist, ${watch.list.length} saved`} className="ctl inline-flex items-center gap-1.5 !py-1" onClick={() => setWl(w => !w)}><Icon name="star" size={13} fill={watch.list.length > 0} /><span className="max-sm:hidden">Watchlist</span><span className="num">{watch.list.length}</span></button>
              {wl && <><div className="fixed inset-0 z-10" onClick={() => setWl(false)} /><div className="absolute right-0 top-full z-20 mt-1 w-80 max-w-[calc(100vw-24px)] border border-line bg-white px-3 py-2 shadow-[0_6px_20px_rgba(15,27,45,.14)] max-sm:fixed max-sm:inset-x-3 max-sm:top-14 max-sm:w-auto">{!watch.list.length && <div className="py-1 text-muted">Select the star on any indicator on the Overview page to keep it here.</div>}
                {watch.list.map(id => { const s = get(id), l = latest(s); return <div key={id} className="flex items-center gap-2 border-b border-line-2 py-1.5 text-[12.5px] last:border-0"><span className="flex-1 leading-snug">{s?.title ?? id}</span><span className="num text-right leading-snug">{s && l ? <><b className="font-semibold">{show(s, l.v)}</b><br /><span className="text-[11.5px] text-muted">{fmtPeriod(l.p)}</span></> : 'Awaiting'}</span><button className="icon-btn" aria-label={`Remove ${s?.title ?? id} from watchlist`} onClick={() => watch.toggle(id)}><Icon name="close" size={12} /></button></div> })}</div></>}
            </div>
            <button className="bg-accent px-3 py-1 text-[12.5px] font-medium leading-[20px] text-white hover:bg-navy pointer-coarse:py-2" onClick={() => setChat(true)} aria-label="Ask the analyst">Ask<span className="max-sm:hidden"> the analyst</span></button>
          </div>
          {peers.rows.length > 0 && <div className="num hidden gap-x-4 overflow-hidden whitespace-nowrap border-t border-line-2 px-5 py-1 text-[12px] text-muted md:flex"><span>Regional context: real GDP growth, {peers.year} (<a className="link" href={peers.url} target="_blank" rel="noreferrer">World Bank</a>)</span>{peers.rows.map(r => <span key={r.n}>{r.n} <b className="font-semibold text-ink">{r.v}</b></span>)}</div>}
        </header>
        <main id="main" tabIndex={-1} className="outline-none"><Suspense fallback={<div className="p-5 text-muted">Loading section…</div>}><Page /></Suspense></main>
        <footer className="border-t border-line px-3 py-4 text-[12px] text-muted sm:px-5">Sources are cited on each panel; limitations are listed under <a className="link" href="#sources">Data Sources &amp; Methodology</a>. Scenarios are illustrations, not official forecasts.</footer>
      </div>
      {chat && <Assistant onClose={closeChat} />}
    </div>
  )
}
