export interface SourceDef {
  id: string; name: string; group: 'Malaysia' | 'International'; provides: string; url: string
  status: 'connected' | 'configured-unverified' | 'manual' | 'awaiting'; how: string
}
export const sourceRegistry: SourceDef[] = [
  { id: 'dosm', name: 'Department of Statistics Malaysia (DOSM)', group: 'Malaysia', provides: 'GDP (quarterly, sectoral, expenditure), CPI, labour force, household income & poverty, population, trade, industrial production', url: 'https://open.dosm.gov.my/', status: 'connected', how: 'OpenDOSM / data.gov.my API (pipeline/connectors/opendosm.py). Connected: quarterly GDP (real/nominal, supply and demand side), CPI and inflation, labour force (national, youth, by state), merchandise trade by SITC section, household income/poverty/Gini (national and state), wages. Not yet found in the catalogue: trade by partner country, IPI wiring, population, household expenditure.' },
  { id: 'bnm', name: 'Bank Negara Malaysia (BNM)', group: 'Malaysia', provides: 'OPR, exchange rates, reserves, bond yields, credit, household debt, financial stability', url: 'https://www.bnm.gov.my/', status: 'configured-unverified', how: 'BNM Open API (api.bnm.gov.my) returned a Cloudflare bot challenge to this environment, so it could not be used and no workaround was attempted. Run the ingest from a host BNM allows, or import OPR/FX/reserves/yields as CSV from BNM publications.' },
  { id: 'mof', name: 'Ministry of Finance (MOF)', group: 'Malaysia', provides: 'Federal budget, revenue, expenditure, deficit, debt, Fiscal Outlook & Federal Government Revenue Estimates', url: 'https://www.mof.gov.my/', status: 'manual', how: 'Published as PDF/Excel: transcribe via data/manual/*.json (requires verifier + citation) or CSV import.' },
  { id: 'miti', name: 'Ministry of Investment, Trade and Industry (MITI)', group: 'Malaysia', provides: 'Trade policy, FTAs, industrial policy, NIMP 2030', url: 'https://www.miti.gov.my/', status: 'manual', how: 'FTA registry maintained in src/content/agreements.ts with per-record verification notes.' },
  { id: 'matrade', name: 'MATRADE', group: 'Malaysia', provides: 'Export/import statistics, trade performance', url: 'https://www.matrade.gov.my/', status: 'awaiting', how: 'Partner and product breakdowns need a dataset import (CSV/Excel).' },
  { id: 'mida', name: 'MIDA', group: 'Malaysia', provides: 'Approved investments by sector, origin and industry', url: 'https://www.mida.gov.my/', status: 'awaiting', how: 'Performance reports published as PDF; transcribe via manual import.' },
  { id: 'epu', name: 'Economic Planning Unit (Ministry of Economy)', group: 'Malaysia', provides: 'Development plans and frameworks (RMK13, Ekonomi MADANI, NETR)', url: 'https://ekonomi.gov.my/', status: 'manual', how: 'Frameworks registry in src/content/strategies.ts.' },
  { id: 'wb', name: 'World Bank — World Development Indicators', group: 'International', provides: 'Annual macro, trade, fiscal, labour, social indicators for Malaysia and comparators', url: 'https://databank.worldbank.org/source/world-development-indicators', status: 'connected', how: 'World Bank Indicators API via pipeline/connectors/worldbank.py.' },
  { id: 'imf', name: 'International Monetary Fund', group: 'International', provides: 'WEO projections, Article IV', url: 'https://www.imf.org/en/Countries/MYS', status: 'awaiting', how: 'Needs api host access (imf.org) or CSV import of WEO.' },
  { id: 'undp', name: 'UNDP — Human Development Reports', group: 'International', provides: 'Human Development Index', url: 'https://hdr.undp.org/data-center', status: 'awaiting', how: 'CSV import of HDR time series.' },
  { id: 'unctad', name: 'UNCTAD', group: 'International', provides: 'FDI and trade statistics', url: 'https://unctadstat.unctad.org/', status: 'awaiting', how: 'CSV import.' },
  { id: 'oecd', name: 'OECD', group: 'International', provides: 'Economic indicators and policy analysis', url: 'https://www.oecd.org/', status: 'awaiting', how: 'To be connected.' },
  { id: 'adb', name: 'Asian Development Bank', group: 'International', provides: 'ADO forecasts, Key Indicators', url: 'https://data.adb.org/', status: 'awaiting', how: 'CSV import.' },
  { id: 'ilo', name: 'ILO (ILOSTAT)', group: 'International', provides: 'Labour statistics (WDI includes ILO modelled estimates)', url: 'https://ilostat.ilo.org/', status: 'awaiting', how: 'Direct ILOSTAT connector pending; WDI modelled estimates used meanwhile, labelled "estimate".' },
  { id: 'wto', name: 'WTO', group: 'International', provides: 'Trade statistics, RTA database', url: 'https://www.wto.org/', status: 'manual', how: 'RTA database used to verify agreement status.' },
  { id: 'asean', name: 'ASEAN Secretariat (ASEANstats)', group: 'International', provides: 'Regional trade and investment', url: 'https://www.aseanstats.org/', status: 'awaiting', how: 'CSV import.' },
]
export const limitations = [
  'DOSM series (quarterly/monthly) are the primary source for GDP, CPI, labour, trade and household statistics; annual World Bank series are used where DOSM data are not ingested (fiscal, FDI, reserves, exchange rate, cross-country comparison) and lag national releases by months to a year.',
  'DOSM sector and expenditure codes (p0–p6, e0–e6) are labelled by structure in pipeline/sources.json; confirm against the OpenDOSM data dictionary. Household survey indicators exist only for survey years.',
  'World Bank "ILO modelled estimates" for labour indicators are model-based and can differ from DOSM Labour Force Survey figures; they are labelled "estimate".',
  'Exports and imports from the World Bank are goods AND services on a national-accounts / BoP basis in current US dollars; they are not the DOSM customs-basis merchandise trade series in ringgit.',
  'Exchange-rate series are annual period averages, not daily market rates.',
  'Government finance series from the World Bank cover central government only and may follow different definitions from MOF federal-government figures.',
  'Derived series (trade balance, growth rates computed from levels) are computed in the browser from published levels and are marked "derived".',
  'Correlation charts show co-movement only. They do not establish causation.',
  'Researcher affiliations and agreement dates in the registries are editorial drafts and carry explicit "verify" notes until confirmed against primary sources.',
]
