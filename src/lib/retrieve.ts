import type { Series } from './types'
import { agreements } from '../content/agreements'
import { strategies } from '../content/strategies'
import { issues, institutions } from '../content/outlook'
import { latest, previous } from './stats'

export interface Evidence { kind: 'data' | 'registry' | 'perspective' | 'gap'; text: string; cite?: { label: string; url: string } }
const SYN: [RegExp, string[]][] = [
  [/gdp|growth|output|economy/i, ['NY.GDP.MKTP.KD.ZG', 'NY.GDP.PCAP.KD.ZG']], [/inflation|cpi|prices?|cost of living|purchasing/i, ['FP.CPI.TOTL.ZG', 'NE.CON.PRVT.PC.KD.ZG']],
  [/unemploy|jobs?|labou?r|employment/i, ['SL.UEM.TOTL.ZS', 'SL.UEM.1524.ZS', 'SL.TLF.CACT.ZS']], [/export|import|trade|depend/i, ['NE.EXP.GNFS.ZS', 'NE.IMP.GNFS.ZS', 'NE.TRD.GNFS.ZS']],
  [/fdi|foreign invest|investment|compet/i, ['BX.KLT.DINV.WD.GD.ZS', 'BX.KLT.DINV.CD.WD', 'NE.GDI.FTOT.ZS']], [/debt|fiscal|deficit|budget/i, ['GC.DOD.TOTL.GD.ZS', 'GC.NLD.TOTL.GD.ZS', 'GC.REV.XGRT.GD.ZS']],
  [/ringgit|currency|exchange|myr/i, ['PA.NUS.FCRF']], [/inequal|gini|income|poverty|household|welfare|living/i, ['SI.POV.GINI', 'SI.DST.FRST.20', 'SI.DST.05TH.20', 'NE.CON.PRVT.PC.KD.ZG']],
  [/weakness|structural|productiv|manufactur|semicond/i, ['SL.GDP.PCAP.EM.KD', 'NV.IND.MANF.ZS']], [/reserve/i, ['FI.RES.TOTL.CD']], [/current account/i, ['BN.CAB.XOKA.GD.ZS']],
]
const COUNTRIES: Record<string, string> = { singapore: 'SGP', indonesia: 'IDN', thailand: 'THA', vietnam: 'VNM', philippines: 'PHL', china: 'CHN', korea: 'KOR', india: 'IND' }
const GAPS: [RegExp, string][] = [
  [/china|united states|\bus\b|america|partner|depend/i, 'Bilateral trade by partner (China, US, EU, etc.) is NOT yet ingested (awaiting DOSM / MATRADE data), so partner dependency cannot be quantified from verified data here.'],
  [/housing|afford/i, 'House-price and housing-affordability series are NOT yet ingested, so housing affordability cannot be assessed from verified data here.'],
  [/semicond|chip|e&e|electronics/i, 'Semiconductor-specific export, investment and market-share data are NOT yet ingested; only economy-wide proxies (manufacturing share, FDI, trade openness) are available.'],
  [/energy transition|netr/i, 'NETR targets and implementation data have not yet been transcribed from the official document.'],
]

export function retrieve(q: string, all: Series[]): Evidence[] {
  const ev: Evidence[] = []
  const codes = new Set<string>(); SYN.forEach(([re, cs]) => re.test(q) && cs.forEach(c => codes.add(c)))
  const isos = Object.entries(COUNTRIES).filter(([n]) => q.toLowerCase().includes(n)).map(([, i]) => i)
  const dosm = (ids: string[]) => ids.forEach(i => { const s = all.find(x => x.id === i); if (s) mk(s) })
  const mk = (s: Series) => {
    const a = latest(s), b = previous(s); if (!a) return
    ev.push({ kind: 'data', text: `${s.country}: ${s.title} = ${a.v.toLocaleString('en-GB', { maximumFractionDigits: 2 })} ${s.unit} in ${a.p} (${a.s ?? s.status}; ${s.measure})${b ? `, previous ${b.v.toLocaleString('en-GB', { maximumFractionDigits: 2 })} in ${b.p}` : ''}.`, cite: { label: `${s.source.name} — ${s.source.dataset ?? s.id}`, url: s.source.url } })
  }
  if (/gdp|growth|economy|output/i.test(q)) dosm(['dosm.gdp_real.yoy', 'dosm.gdp_real.qoq_sa'])
  if (/inflation|cpi|prices?|cost of living|purchasing/i.test(q)) dosm(['dosm.cpi.yoy'])
  if (/unemploy|jobs?|labou?r|employment/i.test(q)) dosm(['dosm.lfs.u_rate', 'dosm.lfs.p_rate', 'dosm.lfs.youth_u_rate'])
  if (/export|import|trade/i.test(q)) dosm(['dosm.trade.exports.overall', 'dosm.trade.imports.overall'])
  if (/inequal|gini|income|poverty|household|welfare|living|wage|purchasing/i.test(q)) dosm(['dosm.hh_income.median', 'dosm.hh_poverty.absolute', 'dosm.hh_gini', 'dosm.wages.median'])
  for (const c of codes) {
    for (const iso of ['MYS', ...(c.startsWith('BX.') || c.startsWith('NE.TRD') || c.startsWith('NY.GDP') ? isos : [])]) {
      const s = all.find(x => x.id === `WB.${c}.${iso}`); if (s) mk(s)
    }
  }
  const words = q.toLowerCase().split(/\W+/).filter(w => w.length > 3)
  const hit = (t: string) => words.some(w => t.toLowerCase().includes(w))
  agreements.filter(a => hit(a.name + a.short)).slice(0, 3).forEach(a => ev.push({ kind: 'registry', text: `${a.short}: ${a.status}${a.effective ? `, effective ${a.effective}` : ''}. ${a.verify}`, cite: a.sources[0] }))
  strategies.filter(s => hit(s.name + s.short) || (/energy transition/i.test(q) && s.id === 'netr')).slice(0, 3).forEach(s => ev.push({ kind: 'registry', text: `${s.short} (${s.owner}; ${s.period}): ${s.intends} Status: ${s.status}. Challenges noted: ${s.challenges}`, cite: s.sources[0] }))
  if (/structural|weakness|model|grow|purchasing|household|compet|heading|outlook/i.test(q)) issues[0].perspectives.forEach(p => ev.push({ kind: 'perspective', text: `Perspective ${p.key} — ${p.label}: ${p.argument} Potential weakness: ${p.weaknesses}` }))
  GAPS.forEach(([re, t]) => re.test(q) && ev.push({ kind: 'gap', text: t }))
  if (!ev.length) ev.push({ kind: 'gap', text: 'No ingested dataset or registry entry matches this question. Try asking about GDP, inflation, employment, trade openness, FDI, fiscal position, inequality, a trade agreement or a national strategy.' })
  if (/research|institution|world bank|imf|adb/i.test(q)) institutions.forEach(i => ev.push({ kind: 'registry', text: `${i.name}: ${i.products}`, cite: { label: i.name, url: i.url } }))
  return ev
}
