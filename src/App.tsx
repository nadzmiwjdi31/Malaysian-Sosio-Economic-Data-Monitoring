import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react'
import { NAV, type PageKey } from './lib/nav'
import { useData } from './lib/data'
import { useWatch } from './lib/watch'
import { fmtDate, show } from './lib/format'
import { latest } from './lib/stats'
import { agreements } from './content/agreements'
import { strategies } from './content/strategies'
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
  const { all, lastIngest, loading, get } = useData(); const watch = useWatch()
  useEffect(() => { const h = () => { setPage(getHash()); setMenu(false); window.scrollTo(0, 0) }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  const Page = PAGES[page]

  const results = useMemo(() => {
    const t = q.trim().toLowerCase(); if (t.length < 2) return []
    const r: { label: string; sub: string; to: PageKey }[] = []
    all.filter(s => s.country === 'MYS' && (s.title + s.id).toLowerCase().includes(t)).slice(0, 6).forEach(s => r.push({ label: s.title, sub: `Series · ${s.unit}`, to: s.section === 'trade' ? 'trade' : s.section === 'fiscal' || s.section === 'monetary' ? 'monfis' : s.section === 'social' ? 'social' : s.section === 'investment' ? 'investment' : 'macro' }))
    agreements.filter(a => (a.name + a.short + a.parties.join()).toLowerCase().includes(t)).slice(0, 4).forEach(a => r.push({ label: a.name, sub: `Agreement · ${a.status}`, to: 'agreements' }))
    strategies.filter(s => (s.name + s.short).toLowerCase().includes(t)).slice(0, 4).forEach(s => r.push({ label: s.name, sub: 'National strategy', to: 'strategies' }))
    NAV.filter(n => n[1].toLowerCase().includes(t)).forEach(n => r.push({ label: n[1], sub: 'Section', to: n[0] }))
    return r
  }, [q, all])

  return (
    <div className="flex min-h-full">
      <nav className={`${menu ? 'fixed inset-0 z-20 w-56' : 'hidden'} shrink-0 bg-navy text-slate-200 lg:static lg:block lg:w-56`}>
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="border-b border-white/10 p-3"><div className="flex items-center gap-2"><MalaysiaFlag /><b className="text-[15px] tracking-wide text-white">MESID</b></div><div className="mt-0.5 text-[10.5px] leading-tight text-slate-400">Malaysia Economic &amp; Strategic Intelligence Dashboard</div></div>
          <ul className="flex-1 overflow-auto py-1">{NAV.map(([k, l], i) => (
            <li key={k}><a href={`#${k}`} aria-current={page === k ? 'page' : undefined} className={`flex gap-2 px-3 py-1.5 text-[12.5px] ${page === k ? 'border-l-2 border-accent bg-navy-2 text-white' : 'border-l-2 border-transparent hover:bg-navy-2'}`}><span className="w-4 text-slate-500">{i + 1}</span>{l}</a></li>))}</ul>
          <div className="border-t border-white/10 p-3 text-[10.5px] text-slate-400">Figures are shown only if ingested from a cited source. Otherwise sections read “Awaiting integration”.</div>
        </div>
      </nav>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-line bg-white">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
            <button className="border border-line px-2 lg:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(m => !m)}>☰</button>
            <div className="num text-[12px]"><div className="font-semibold text-navy">{now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' })} · {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kuala_Lumpur' })} MYT</div>
              <div className="text-muted">{loading ? 'Loading data…' : lastIngest ? `Latest ingest ${fmtDate(lastIngest)}` : 'No data ingested yet'}</div></div>
            <div className="hidden text-[11.5px] text-muted md:block" title="Global economic context">Global context: <span className="italic">awaiting integration (IMF WEO / World Bank GEP)</span></div>
            <div className="relative ml-auto w-full max-w-xs">
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search indicators, agreements, strategies…" aria-label="Search" className="w-full border border-line px-2 py-1 text-[12.5px]" />
              {results.length > 0 && <ul className="absolute left-0 right-0 top-full z-20 border border-line bg-white shadow">{results.map((r, i) => <li key={i}><button className="block w-full px-2 py-1 text-left hover:bg-accent-soft" onClick={() => { go(r.to); setQ('') }}><div className="text-[12.5px]">{r.label}</div><div className="text-[10.5px] text-muted">{r.sub} → {NAV.find(n => n[0] === r.to)![1]}</div></button></li>)}</ul>}
            </div>
            <div className="relative">
              <button className="border border-line px-2 py-1 text-[12px]" onClick={() => setWl(w => !w)}>★ Watchlist ({watch.list.length})</button>
              {wl && <div className="absolute right-0 top-full z-20 w-72 border border-line bg-white p-2 shadow">{!watch.list.length && <div className="text-muted">Star any KPI card to track it here.</div>}
                {watch.list.map(id => { const s = get(id); const l = latest(s); return <div key={id} className="flex justify-between border-b border-line py-1 text-[12px]"><span>{s?.title ?? id}</span><span className="num">{s && l ? `${show(s, l.v)} (${l.p})` : 'awaiting'} <button className="text-muted" aria-label="Remove from watchlist" onClick={() => watch.toggle(id)}>✕</button></span></div> })}</div>}
            </div>
            <button className="bg-accent px-3 py-1 text-[12px] font-semibold text-white" onClick={() => setChat(true)}>Ask the analyst</button>
          </div>
        </header>
        <main><Suspense fallback={<div className="p-4 text-muted">Loading section…</div>}><Page /></Suspense></main>
        <footer className="border-t border-line p-4 text-[11px] text-muted">MESID · data sourced as cited on each panel · see “Data Sources &amp; Methodology” for limitations. Scenarios are analytical illustrations, not official forecasts.</footer>
      </div>
      {chat && <Assistant onClose={() => setChat(false)} />}
    </div>
  )
}
