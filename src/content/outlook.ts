export interface Researcher {
  name: string; focus: string; lastKnownAffiliation: string; affiliationVerified: boolean
  works: { cite: string; note?: string }[]; note?: string
}
/** Focus areas follow the project brief. Affiliations are last-known and MUST be re-verified; no quotations or forecasts are attributed to any person here. */
export const researchers: Researcher[] = [
  { name: 'Jomo Kwame Sundaram (K. S. Jomo)', focus: 'Structural transformation, inequality, industrial policy, development economics, Malaysia\'s long-term economic model', lastKnownAffiliation: 'Verify current role (previously Universiti Malaya; UN Assistant Secretary-General for Economic Development)', affiliationVerified: false,
    works: [{ cite: 'Jomo K. S. (1986). A Question of Class: Capital, the State, and Uneven Development in Malaya. Oxford University Press.' }, { cite: 'Gomez, E. T. & Jomo K. S. (1997). Malaysia\'s Political Economy: Politics, Patronage and Profits. Cambridge University Press.' }],
    note: 'The brief lists "Jomo Kwame Sundaram" and "K. S. Jomo" separately; these are the same person and are merged here.' },
  { name: 'Apurva Sanghi', focus: 'Macroeconomic outlook, productivity, investment, fiscal reform; World Bank analysis', lastKnownAffiliation: 'World Bank (Malaysia country economist role — verify current position)', affiliationVerified: false,
    works: [{ cite: 'World Bank. Malaysia Economic Monitor (series).', note: 'Attach specific issues and authorship once confirmed.' }] },
  { name: 'Yeah Kim Leng', focus: 'Malaysian macroeconomic performance and economic policy', lastKnownAffiliation: 'Sunway University (verify)', affiliationVerified: false, works: [] },
  { name: 'Lee Heng Guie', focus: 'Economic outlook, fiscal conditions and business sentiment', lastKnownAffiliation: 'Socio-Economic Research Centre (SERC) (verify)', affiliationVerified: false, works: [] },
  { name: 'Geoffrey Williams', focus: 'Malaysian economic policy, fiscal reform and structural challenges', lastKnownAffiliation: 'Malaysia University of Science and Technology (verify)', affiliationVerified: false, works: [] },
  { name: 'Edmund Terence Gomez', focus: 'Corporate governance, political economy, institutional reform, economic concentration', lastKnownAffiliation: 'Universiti Malaya (verify)', affiliationVerified: false,
    works: [{ cite: 'Gomez, E. T. & Jomo K. S. (1997). Malaysia\'s Political Economy: Politics, Patronage and Profits. Cambridge University Press.' }, { cite: 'Gomez, E. T. (1999). Chinese Business in Malaysia: Accumulation, Ascendance, Accommodation. University of Hawai\'i Press.' }] },
]

export interface Institution { name: string; products: string; url: string }
export const institutions: Institution[] = [
  { name: 'World Bank', products: 'Malaysia Economic Monitor; Country Economic Memorandum', url: 'https://www.worldbank.org/en/country/malaysia' },
  { name: 'International Monetary Fund', products: 'Article IV consultation; World Economic Outlook', url: 'https://www.imf.org/en/Countries/MYS' },
  { name: 'Asian Development Bank', products: 'Asian Development Outlook; country updates', url: 'https://www.adb.org/countries/malaysia/main' },
  { name: 'OECD', products: 'Economic Outlook for Southeast Asia, China and India', url: 'https://www.oecd.org/' },
  { name: 'Khazanah Research Institute (KRI)', products: 'State of Households; labour, inequality and housing research', url: 'https://www.krinstitute.org/' },
  { name: 'Institute of Strategic and International Studies (ISIS) Malaysia', products: 'Policy and strategic research', url: 'https://www.isis.org.my/' },
  { name: 'Malaysian Institute of Economic Research (MIER)', products: 'Business Conditions & Consumer Sentiments surveys; economic outlook', url: 'https://www.mier.org.my/' },
  { name: 'Bank Negara Malaysia', products: 'Annual Report; Quarterly Bulletin; Monetary Policy Statements', url: 'https://www.bnm.gov.my/' },
]

export interface Perspective {
  key: string; label: string; schools: string
  argument: string; evidence: string[]; assumptions: string; weaknesses: string; policy: string; who: string
  /** Series on this dashboard that bear on the argument (kept as ids so the page can render the live values). */
  indicators: { code: string; label: string }[]
}
export interface Issue { id: string; title: string; question: string; perspectives: Perspective[] }
export const issues: Issue[] = [
  { id: 'growth-model', title: 'Malaysia\'s economic growth model', question: 'Is the current export- and FDI-led model sufficient to deliver high-income status with shared prosperity?',
    perspectives: [
      { key: 'A', label: 'Mainstream macroeconomic & institutional', schools: 'Macro-stability, open-economy, structural-reform tradition',
        argument: 'Sustained growth rests on macroeconomic stability, openness to investment, productivity improvements and fiscal consolidation with structural reform.',
        evidence: ['Openness and FDI inflows (see indicators)', 'Fiscal balance and debt trajectory', 'Institutional macro-outlook reports (World Bank, IMF, ADB) — attach specific editions'],
        assumptions: 'Reforms are implemented as announced; global trade remains broadly open; productivity responds to investment and skills.',
        weaknesses: 'May under-weight distributional outcomes and domestic value capture; institutional forecasts tend to cluster.',
        policy: 'Fiscal consolidation and subsidy rationalisation; investment promotion; skills and productivity programmes.', who: 'World Bank, IMF, ADB, BNM analysis; individual economists to be attributed from specific publications',
        indicators: [{ code: 'NY.GDP.MKTP.KD.ZG', label: 'Real GDP growth' }, { code: 'BX.KLT.DINV.WD.GD.ZS', label: 'FDI inflows % GDP' }, { code: 'GC.NLD.TOTL.GD.ZS', label: 'Fiscal balance % GDP' }] },
      { key: 'B', label: 'Structuralist & development economics', schools: 'Industrial policy, structural transformation tradition',
        argument: 'Growth dependent on foreign investment and external demand risks a middle-income trap; domestic value creation, industrial upgrading and wage growth need active policy.',
        evidence: ['Labour share and wage trends (awaiting DOSM data)', 'Share of manufacturing in GDP', 'Income shares by quintile'],
        assumptions: 'State capacity can steer upgrading; domestic firms can move up value chains.',
        weaknesses: 'Industrial policy has a mixed record; fiscal cost and governance risks.', policy: 'Targeted industrial policy, domestic-linkage building, wage and labour-share objectives.', who: 'Associated with the research focus of Jomo K. S.; verify against specific works',
        indicators: [{ code: 'NV.IND.MANF.ZS', label: 'Manufacturing % GDP' }, { code: 'SI.DST.FRST.20', label: 'Bottom-20% income share' }, { code: 'SL.GDP.PCAP.EM.KD', label: 'Labour productivity' }] },
      { key: 'C', label: 'Political economy', schools: 'Institutions, governance, market structure',
        argument: 'Outcomes depend on institutional quality, market concentration and political–business relationships that shape who benefits.',
        evidence: ['Governance indicators (awaiting integration)', 'Corporate concentration studies — attach specific publications'],
        assumptions: 'Institutions explain policy implementation gaps.', weaknesses: 'Hard to quantify; risk of over-attributing outcomes to institutions.', policy: 'Governance and procurement reform, competition policy, transparency.', who: 'Associated with the research focus of Edmund Terence Gomez; verify against specific works',
        indicators: [{ code: 'GC.TAX.TOTL.GD.ZS', label: 'Tax revenue % GDP' }, { code: 'SI.POV.GINI', label: 'Gini index' }] },
      { key: 'D', label: 'Business & competitiveness', schools: 'Operating environment, supply-chain positioning',
        argument: 'Competitiveness depends on operating costs, labour availability, infrastructure, energy and regulatory efficiency within global supply chains.',
        evidence: ['Business sentiment surveys (MIER, awaiting integration)', 'Trade openness'], assumptions: 'Cost and ease of doing business drive investment location.',
        weaknesses: 'Short-term cost focus may neglect long-run capability and social outcomes.', policy: 'Labour-market flexibility, infrastructure and energy supply, regulatory streamlining.', who: 'MIER surveys; business associations; analysts focused on business sentiment (e.g. SERC) — attach specific publications',
        indicators: [{ code: 'NE.TRD.GNFS.ZS', label: 'Trade % GDP' }, { code: 'NE.GDI.FTOT.ZS', label: 'Gross fixed capital formation % GDP' }] },
    ] },
]

export interface Scenario {
  key: 'base' | 'up' | 'down'; name: string; narrative: string
  growth: number; inflation: number; investment: string; employment: string; trade: string; fiscal: string; welfare: string; risks: string; opportunities: string
}
/** ILLUSTRATIVE editor assumptions — not forecasts. Users can edit the numeric assumptions on the page. */
export const scenarios: Scenario[] = [
  { key: 'base', name: 'Baseline', narrative: 'Current trajectory continues: moderate growth, gradual structural reform, continued foreign investment.', growth: 4.5, inflation: 2.5,
    investment: 'FDI continues; domestic investment tracks GDP.', employment: 'Stable labour market; gradual wage gains.', trade: 'Export growth follows global demand; E&E remains central.', fiscal: 'Gradual consolidation; subsidy rationalisation phased.', welfare: 'Real household incomes grow modestly.', risks: 'External demand slowdown; delayed reform.', opportunities: 'Supply-chain diversification inflows.' },
  { key: 'up', name: 'Optimistic', narrative: 'Industrial upgrading succeeds: stronger domestic investment, productivity and wage growth, technology development and better institutional efficiency.', growth: 5.5, inflation: 2.2,
    investment: 'Domestic investment rises as a share of GDP; higher-value FDI.', employment: 'Skilled-job creation; faster wage growth.', trade: 'Higher domestic value-added in exports.', fiscal: 'Higher revenue base supports consolidation and investment.', welfare: 'Faster real income growth; lower inequality.', risks: 'Execution risk; talent shortages.', opportunities: 'Semiconductor, data-centre and energy-transition value chains.' },
  { key: 'down', name: 'Downside', narrative: 'External shocks, geopolitical fragmentation, weak productivity, fiscal constraints, currency pressure and delayed reform.', growth: 2.5, inflation: 3.5,
    investment: 'Investment deferred; FDI diverted.', employment: 'Weaker hiring; wage stagnation.', trade: 'Export contraction; tariff exposure.', fiscal: 'Revenue shortfall; consolidation stalls.', welfare: 'Real incomes squeezed by inflation.', risks: 'Tariffs, currency depreciation, capital-flow reversals.', opportunities: 'Limited; possible trade diversion benefits.' },
]

export interface Risk {
  id: string; title: string; background: string; why: string; impact: string; sectors: string[]; opportunities: string; vulnerabilities: string
  indicators: { code: string; label: string }[]
}
export const risks: Risk[] = [
  { id: 'us-china', title: 'US–China strategic competition', background: 'Persistent strategic competition shapes technology controls, tariffs and supply-chain location decisions.', why: 'Malaysia sits in electronics supply chains serving both economies.', impact: 'Transmission via export demand, FDI diversion and technology-control compliance.', sectors: ['E&E', 'Semiconductors', 'Manufacturing'], opportunities: '"China-plus-one" investment diversion.', vulnerabilities: 'Export concentration; secondary-sanction and transshipment scrutiny.', indicators: [{ code: 'NE.TRD.GNFS.ZS', label: 'Trade % GDP' }, { code: 'BX.KLT.DINV.CD.WD', label: 'FDI inflows' }] },
  { id: 'tariffs', title: 'Global trade tensions, tariffs and protectionism', background: 'Rising use of tariffs and trade remedies fragments markets.', why: 'Trade exceeds the size of Malaysia\'s economy, so external demand drives output.', impact: 'Direct tariff exposure and indirect demand effects.', sectors: ['E&E', 'Palm oil', 'Rubber products', 'Furniture'], opportunities: 'Trade diversion; FTA network (RCEP, CPTPP).', vulnerabilities: 'Dependence on a few markets.', indicators: [{ code: 'NE.EXP.GNFS.ZS', label: 'Exports % GDP' }, { code: 'NE.EXP.GNFS.KD.ZG', label: 'Export volume growth' }] },
  { id: 'semis', title: 'Semiconductor supply chains', background: 'Governments are re-shoring and diversifying chip supply chains; AI demand reshapes the cycle.', why: 'Malaysia is prominent in back-end assembly, test and packaging.', impact: 'Cycle-driven export swings; opportunity to move up the value chain (NSS).', sectors: ['Semiconductors', 'E&E'], opportunities: 'Advanced packaging; design.', vulnerabilities: 'Cyclicality; talent, power and water constraints.', indicators: [{ code: 'NV.IND.MANF.ZS', label: 'Manufacturing % GDP' }] },
  { id: 'asean', title: 'ASEAN economic integration', background: 'ATIGA upgrades, digital-economy frameworks and regional supply chains.', why: 'Largest regional trade bloc for Malaysia.', impact: 'Deeper intra-regional value chains.', sectors: ['Manufacturing', 'Digital', 'Logistics'], opportunities: 'Regional market scale.', vulnerabilities: 'Uneven implementation; non-tariff barriers.', indicators: [] },
  { id: 'oil', title: 'Global oil prices and energy security', background: 'Commodity price swings drive petroleum and LNG export receipts and subsidy costs.', why: 'Petroleum-related revenue and fuel subsidies affect the fiscal position.', impact: 'Revenue and terms-of-trade effects; subsidy bill.', sectors: ['Oil & gas', 'Transport', 'Utilities'], opportunities: 'Windfall revenue when prices are high.', vulnerabilities: 'Revenue volatility; subsidy burden.', indicators: [{ code: 'GC.XPN.TRFT.ZS', label: 'Subsidies & transfers % expense' }] },
  { id: 'rates', title: 'Global interest-rate movements', background: 'US and global monetary policy shifts capital flows and exchange rates.', why: 'Affects ringgit, portfolio flows and funding costs.', impact: 'Currency and bond-yield transmission.', sectors: ['Financial', 'Property'], opportunities: 'Lower global rates ease funding.', vulnerabilities: 'Capital outflows, currency depreciation.', indicators: [{ code: 'PA.NUS.FCRF', label: 'MYR per US$' }, { code: 'FR.INR.LEND', label: 'Lending rate' }] },
  { id: 'geo', title: 'Geopolitical instability and conflicts affecting trade and energy', background: 'Regional and global conflicts disrupt shipping lanes and energy markets.', why: 'Malaysia relies on maritime trade through the Strait of Malacca and South China Sea.', impact: 'Freight, insurance and commodity prices.', sectors: ['Logistics', 'Energy', 'Manufacturing'], opportunities: 'Port and transshipment demand.', vulnerabilities: 'Sea-lane disruption.', indicators: [] },
  { id: 'shipping', title: 'Global shipping and logistics disruptions', background: 'Container rates and port congestion affect trade costs.', why: 'Import inputs and exports are sea-borne.', impact: 'Input costs and delivery times.', sectors: ['Manufacturing', 'Logistics'], opportunities: 'Port Klang / Tanjung Pelepas hub role.', vulnerabilities: 'Cost pass-through to consumers.', indicators: [] },
]
