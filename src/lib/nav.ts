export const NAV = [
  ['overview', 'Overview'], ['macro', 'Macroeconomy'], ['trade', 'International Trade'], ['investment', 'Investment & Industry'],
  ['monfis', 'Monetary & Fiscal'], ['social', 'Social Development'], ['agreements', 'Trade Agreements'], ['strategies', 'National Strategies'],
  ['outlook', 'Economic Outlook'], ['geo', 'Geopolitical Monitor'], ['sources', 'Data Sources & Methodology'],
] as const
export const NAV_GROUPS: [string, PageKey[]][] = [
  ['', ['overview']], ['Data', ['macro', 'trade', 'investment', 'monfis', 'social']], ['Policy', ['agreements', 'strategies']], ['Analysis', ['outlook', 'geo']], ['Reference', ['sources']],
]
export type PageKey = (typeof NAV)[number][0]
