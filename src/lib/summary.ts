import type { Series } from './types'
import { fmtPeriod } from './format'
import { annualAvg, latest, previous, yoyOf } from './stats'

type Pick = (...ids: string[]) => Series | undefined
const f1 = (n: number) => n.toFixed(1)
/** "grew 4.9%" or "contracted 1.2%": the verb must follow the sign. */
const grew = (n: number) => (n < 0 ? `contracted ${f1(-n)}%` : `grew ${f1(n)}%`)
const rm = (v: number) => `RM${(v / 1e9).toFixed(1)}bn`

/** Rule-based summary. Every clause is produced from an ingested observation and cites its period. Returns [] when no data exist. */
export function buildSummary(pick: Pick): { text: string; refs: Series[] }[] {
  const out: { text: string; refs: Series[] }[] = []
  const add = (text: string, ...refs: (Series | undefined)[]) => out.push({ text, refs: refs.filter(Boolean) as Series[] })

  const gy = pick('dosm.gdp_real.yoy'), gq = pick('dosm.gdp_real.qoq_sa'), ga = pick('WB.NY.GDP.MKTP.KD.ZG.MYS')
  const a = latest(gy), b = previous(gy), q = latest(gq)
  if (a) add(`Real GDP ${grew(a.v)} year-on-year in ${fmtPeriod(a.p)}${q ? ` (${f1(q.v)}% quarter-on-quarter, seasonally adjusted, in ${fmtPeriod(q.p)})` : ''}${b ? `, versus ${f1(b.v)}% in ${fmtPeriod(b.p)}` : ''}.`, gy, gq)
  else if (latest(ga)) add(`Real GDP ${grew(latest(ga)!.v)} in ${fmtPeriod(latest(ga)!.p)} (annual, constant prices).`, ga)

  const cy = pick('dosm.cpi.yoy', 'WB.FP.CPI.TOTL.ZG.MYS'), u = pick('dosm.lfs.u_rate', 'WB.SL.UEM.TOTL.ZS.MYS')
  const c = latest(cy), cu = latest(u)
  if (c) add(`Headline consumer-price inflation was ${f1(c.v)}% year-on-year in ${fmtPeriod(c.p)}${previous(cy) ? ` (${fmtPeriod(previous(cy)!.p)}: ${f1(previous(cy)!.v)}%)` : ''}.`, cy)
  if (cu) add(`The unemployment rate was ${f1(cu.v)}% in ${fmtPeriod(cu.p)}${previous(u) ? `, ${previous(u)!.v > cu.v ? 'down from' : previous(u)!.v < cu.v ? 'up from' : 'unchanged from'} ${f1(previous(u)!.v)}% in ${fmtPeriod(previous(u)!.p)}` : ''}.`, u)

  const ex = pick('dosm.trade.exports.overall'), im = pick('dosm.trade.imports.overall'), ey = yoyOf(ex)
  if (latest(ex) && latest(im)) add(`Merchandise exports were ${rm(latest(ex)!.v)} and imports ${rm(latest(im)!.v)} in ${fmtPeriod(latest(ex)!.p)} (customs basis), a trade ${latest(ex)!.v >= latest(im)!.v ? 'surplus' : 'deficit'} of ${rm(Math.abs(latest(ex)!.v - latest(im)!.v))}${latest(ey) ? `; exports ${latest(ey)!.v >= 0 ? 'rose' : 'fell'} ${f1(Math.abs(latest(ey)!.v))}% y/y` : ''}.`, ex, im)

  const wm = pick('dosm.wages.median'), cpiA = annualAvg(pick('dosm.cpi.index'))
  const w = latest(wm), wp = previous(wm)
  if (w && wp && +w.p - +wp.p === 1) {
    const ci = cpiA?.obs.find(o => o.p === w.p), cp = cpiA?.obs.find(o => o.p === wp.p)
    const wg = ((w.v - wp.v) / wp.v) * 100
    add(`Median monthly wages ${wg < 0 ? 'fell' : 'rose'} ${f1(Math.abs(wg))}% to RM${w.v.toLocaleString('en-GB')} in ${fmtPeriod(w.p)}${ci && cp ? `, versus average CPI inflation of ${f1(((ci.v - cp.v) / cp.v) * 100)}% over the same calendar year (derived)` : ''}.`, wm, pick('dosm.cpi.index'))
  }

  const ca = pick('WB.BN.CAB.XOKA.GD.ZS.MYS'), fb = pick('WB.GC.NLD.TOTL.GD.ZS.MYS'), debt = pick('WB.GC.DOD.TOTL.GD.ZS.MYS'), fdi = pick('WB.BX.KLT.DINV.WD.GD.ZS.MYS'), fx = pick('WB.PA.NUS.FCRF.MYS')
  if (latest(ca)) add(`The current account ${latest(ca)!.v >= 0 ? 'recorded a surplus' : 'recorded a deficit'} of ${f1(Math.abs(latest(ca)!.v))}% of GDP in ${fmtPeriod(latest(ca)!.p)} (annual).`, ca)
  const bl = latest(fb), dl = latest(debt)
  if (bl || dl) add(`${bl ? `Central-government net ${bl.v < 0 ? 'borrowing' : 'lending'} was ${f1(Math.abs(bl.v))}% of GDP in ${fmtPeriod(bl.p)}` : ''}${bl && dl ? '; ' : ''}${dl ? `${bl ? 'central-government' : 'Central-government'} debt was ${f1(dl.v)}% of GDP in ${fmtPeriod(dl.p)}` : ''} (World Bank, central government basis).`, fb, debt)
  if (latest(fdi)) add(`Net FDI inflows were ${f1(latest(fdi)!.v)}% of GDP in ${fmtPeriod(latest(fdi)!.p)} (realised balance-of-payments flows, not approved commitments).`, fdi)
  const x = latest(fx), xp = previous(fx)
  if (x && xp) add(`The ringgit averaged ${x.v.toFixed(3)} per US dollar in ${fmtPeriod(x.p)} versus ${xp.v.toFixed(3)} in ${fmtPeriod(xp.p)}, i.e. ${x.v > xp.v ? 'weaker' : x.v < xp.v ? 'stronger' : 'unchanged'} on an annual-average basis.`, fx)
  return out
}
