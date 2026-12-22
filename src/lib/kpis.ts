export interface KpiDef {
  key: string; label: string; ids: string[]; alt?: { id: string; label: string }
  good: 'up' | 'down' | 'neutral'; note?: string; awaiting?: { source: string; how: string }
}
/** `ids` are tried in order: DOSM (latest quarterly/monthly) first, then World Bank annual. */
export const kpis: KpiDef[] = [
  { key: 'gdp', label: 'Real GDP growth', ids: ['dosm.gdp_real.yoy', 'WB.NY.GDP.MKTP.KD.ZG.MYS'], good: 'up' },
  { key: 'ngdp', label: 'Nominal GDP', ids: ['WB.NY.GDP.MKTP.CN.MYS'], good: 'up', note: 'Annual, current prices (not inflation-adjusted)' },
  { key: 'gdppc', label: 'GDP per capita', ids: ['WB.NY.GDP.PCAP.CN.MYS'], alt: { id: 'WB.NY.GDP.PCAP.CD.MYS', label: 'US$' }, good: 'up', note: 'Annual, nominal' },
  { key: 'gni', label: 'GNI per capita', ids: ['WB.NY.GNP.PCAP.CN.MYS'], good: 'up', note: 'Annual, nominal' },
  { key: 'cpi', label: 'Inflation (CPI)', ids: ['dosm.cpi.yoy', 'WB.FP.CPI.TOTL.ZG.MYS'], good: 'neutral' },
  { key: 'unemp', label: 'Unemployment rate', ids: ['dosm.lfs.u_rate', 'WB.SL.UEM.TOTL.ZS.MYS'], good: 'down' },
  { key: 'lfpr', label: 'Labour force participation', ids: ['dosm.lfs.p_rate', 'WB.SL.TLF.CACT.ZS.MYS'], good: 'up' },
  { key: 'opr', label: 'BNM Overnight Policy Rate', ids: ['bnm.opr'], good: 'neutral', awaiting: { source: 'Bank Negara Malaysia', how: 'Its data service blocks automated requests.' } },
  { key: 'fx', label: 'MYR per US$', ids: ['WB.PA.NUS.FCRF.MYS'], good: 'neutral', note: 'Annual average (rising = weaker ringgit); daily rates await BNM' },
  { key: 'res', label: 'Foreign exchange reserves', ids: ['WB.FI.RES.TOTL.CD.MYS'], good: 'up', note: 'Annual, incl. gold, end of period' },
  { key: 'exp', label: 'Exports of goods', ids: ['dosm.trade.exports.overall'], good: 'neutral', note: 'Monthly, customs basis, not seasonally adjusted' },
  { key: 'imp', label: 'Imports of goods', ids: ['dosm.trade.imports.overall'], good: 'neutral', note: 'Monthly, customs basis, not seasonally adjusted' },
  { key: 'ca', label: 'Current account balance', ids: ['WB.BN.CAB.XOKA.GD.ZS.MYS'], good: 'up', note: 'Annual, % of GDP' },
  { key: 'debt', label: 'Government debt', ids: ['WB.GC.DOD.TOTL.GD.ZS.MYS'], good: 'down', note: 'Annual, central government, % of GDP' },
  { key: 'fiscal', label: 'Fiscal balance', ids: ['WB.GC.NLD.TOTL.GD.ZS.MYS'], good: 'up', note: 'Annual, net lending/(borrowing) % of GDP; negative = deficit' },
]
