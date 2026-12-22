import type { KpiDef } from '../lib/kpis'
import { useData } from '../lib/data'
import { useWatch } from '../lib/watch'
import { at, change, latest, previous } from '../lib/stats'
import { fmtDate, fmtPeriod, show } from '../lib/format'
import { Badge, kindOf } from './ui'
import { Spark } from './charts'
import { Icon } from './icons'

export function Kpi({ def }: { def: KpiDef }) {
  const { get } = useData(); const w = useWatch()
  const s = def.ids.map(get).find(Boolean), alt = def.alt ? get(def.alt.id) : undefined
  const cur = latest(s), prev = previous(s), ch = change(s)
  const five = s && cur ? at(s, `${+cur.p.slice(0, 4) - 5}${cur.p.slice(4)}`) : undefined
  const tone = !ch || def.good === 'neutral' || ch.value === 0 ? 'text-ink' : (ch.value > 0) === (def.good === 'up') ? 'text-pos' : 'text-neg'
  const id = s?.id ?? def.ids[0], star = w.list.includes(id)
  return (
    <div className="flex flex-col px-3 pb-2.5 pt-2">
      <div className="flex items-start justify-between gap-1">
        <h3 className="pt-1 text-[12.5px] font-medium leading-tight text-ink">{def.label}</h3>
        <button aria-pressed={star} aria-label={`${star ? 'Remove' : 'Add'} ${def.label} ${star ? 'from' : 'to'} watchlist`} title={star ? 'Remove from watchlist' : 'Add to watchlist'} onClick={() => w.toggle(id)} className={`icon-btn -mr-1.5 ${star ? '!text-warn' : '!text-[#9aa5b3] hover:!text-warn'}`}><Icon name="star" size={14} fill={star} /></button>
      </div>
      {!s || !cur ? <div className="mt-1 text-[11.5px] leading-snug text-muted"><Badge kind="awaiting">Awaiting integration</Badge><div className="mt-1.5">{def.awaiting ? `${def.awaiting.source}. ${def.awaiting.how}` : 'See Data Sources & Methodology.'}</div></div> : <>
        <div className="flex flex-wrap items-baseline gap-x-2"><span className="num text-[23px] font-semibold leading-8 tracking-[-0.01em] text-navy">{show(s, cur.v)}</span>{alt && latest(alt) && <span className="num text-[12px] text-muted">{show(alt, latest(alt)!.v)}</span>}</div>
        {ch && prev && <div className="num text-[12px] leading-snug text-muted"><span className={`inline-flex items-center gap-0.5 font-semibold ${tone}`}><Icon name={ch.value > 0 ? 'up' : ch.value < 0 ? 'down' : 'flat'} size={11} />{Math.abs(ch.value).toFixed(ch.kind === 'pp' ? 2 : 1)}{ch.kind === 'pp' ? (s.unit.startsWith('%') ? ' pp' : '') : '%'}</span> from {show(s, prev.v)} in {fmtPeriod(prev.p)}</div>}
        <div className="my-1"><Spark s={s} /></div>
        <div className="mt-auto text-[11px] leading-[1.45] text-muted">
          <div>{fmtPeriod(cur.p)}. {def.note ?? (s.changeBasis === 'Level' ? s.measure : s.changeBasis)}</div>
          {five && <div className="num">5 years earlier: {show(s, five.v)}</div>}
          <div><a className="link" href={s.source.url} target="_blank" rel="noreferrer" title={s.source.name}>{s.source.name.startsWith('Dep') ? 'DOSM' : 'World Bank'}</a>, {s.sourceUpdated ? `updated ${fmtDate(s.sourceUpdated)}` : `retrieved ${fmtDate(s.retrievedAt)}`}{kindOf(s) !== 'actual' && <> <Badge kind={kindOf(s)} /></>}</div>
        </div>
      </>}
    </div>
  )
}
