export type Status = 'actual' | 'estimate' | 'projected'
export interface Obs { p: string; v: number; s?: Status }
export interface SourceRef { name: string; url: string; dataset?: string; originalPublisher?: string }
export interface Series {
  id: string; title: string; unit: string; section: string; country: string
  frequency: 'annual' | 'quarterly' | 'monthly' | 'daily' | 'irregular'
  measure: string; changeBasis: string; status: Status
  source: SourceRef; retrievedAt: string; sourceUpdated: string | null
  notes: string | null; obs: Obs[]; compare?: boolean; code?: string; dataset?: string; split?: string; splitLabel?: string; splitField?: string
}
export interface Manifest { generatedAt?: string; files: Record<string, { path: string; generatedAt: string; series: number }>; feeds?: { path: string; generatedAt: string; items: number } }
export interface Feed { id: string; publisher: string; name: string; language: string; kind: string; homepage: string; url?: string; status: 'connected' | 'stale' | 'awaiting'; reason?: string; fetchedAt?: string }
export interface Feeds { generatedAt: string; feeds: Feed[]; items: { feed: string; title: string; url: string; date: string }[] }
