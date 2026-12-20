import type { KpiDef } from '../lib/kpis'
import { useData } from '../lib/data'
import { useWatch } from '../lib/watch'
import { change, latest, previous } from '../lib/stats'
import { fmtDate, show } from '../lib/format'
import { Awaiting, Badge } from './ui'
import { Spark } from './charts'

export function Kpi({ def }: { def: KpiDef }) {
  const { get } = useData(); const w = useWatch()
  const s = def.ids.map(get).find(Boolean), alt = def.alt ? get(def.alt.id) : undefined
  const cur = latest(s), prev = previous(s), ch = change(s)
  const five = s && cur ? s.obs.find(o => +o.p === +cur.p - 5) : undefined
  const good = ch ? (def.good === 'neutral' ? 'text-muted' : (ch.value > 0) === (def.good === 'up') ? 'text-pos' : ch.value === 0 ? 'text-muted' : 'text-neg') : 'text-muted'
  const star = w.list.includes(s?.id ?? def.ids[0])
  return (
    <div className="border border-line bg-card p-3">
      <div className="flex items-start justify-between">
        <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">{def.label}</div>
        <button title={star ? 'Remove from watchlist' : 'Add to watchlist'} onClick={() => w.toggle(s?.id ?? def.ids[0])} className={star ? 'text-warn' : 'text-stone-300 hover:text-warn'}>★</button>
      </div>
      {!s || !cur ? (
        <div className="mt-2">{def.awaiting ? <Awaiting compact what="Series not yet ingested" source={def.awaiting.source} how={def.awaiting.how} /> : <Awaiting compact what="Series not yet ingested" source={def.ids[0].startsWith('WB.') ? 'World Bank WDI (annual)' : 'see Data Sources'} how="Run `npm run ingest`." />}</div>
      ) : (<>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="num text-[26px] font-semibold leading-none text-navy">{show(s, cur.v)}</span>
          {alt && latest(alt) && <span className="num text-[13px] text-muted">{show(alt, latest(alt)!.v)}</span>}
        </div>
        <div className="mt-1 flex items-center gap-2 text-[12px]">
          {ch && <span className={`num font-semibold ${good}`}>{ch.value > 0 ? '▲' : ch.value < 0 ? '▼' : '■'} {Math.abs(ch.value).toFixed(2)}{ch.kind === 'pp' ? ' pp' : '%'}</span>}
          {prev && <span className="text-muted">prev {show(s, prev.v)} ({prev.p})</span>}
        </div>
        <Spark s={s} color="#3b6ea5" />
        <div className="text-[11px] leading-snug text-muted">
          {five && <div>5 yrs earlier ({five.p}): <span className="num">{show(s, five.v)}</span></div>}
          <div>{def.note ?? `${s.measure}; ${s.changeBasis}`}</div>
          <div>Period {cur.p} · <Badge kind={cur.s ?? s.status} /> · updated {fmtDate(s.sourceUpdated)}</div>
          <a className="text-accent underline" href={s.source.url} target="_blank" rel="noreferrer">{s.source.name}</a>
        </div>
      </>)}
    </div>
  )
}
