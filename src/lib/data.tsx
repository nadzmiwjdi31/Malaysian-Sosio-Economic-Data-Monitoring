import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Feeds, Manifest, Series } from './types'

interface Store {
  loading: boolean
  manifest: Manifest | null
  all: Series[]
  feeds: Feeds | null
  /** the data files could not be loaded at all */
  failed: boolean
  get: (id: string) => Series | undefined
  wb: (code: string, iso?: string) => Series | undefined
  /** first existing series among the given ids */
  pick: (...ids: string[]) => Series | undefined
  /** all series whose id starts with `prefix.` (split series, e.g. sectors or states) */
  family: (prefix: string) => Series[]
  lastIngest: string | null
}
const Ctx = createContext<Store>(null as never)
export const useData = () => useContext(Ctx)

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ loading: boolean; manifest: Manifest | null; all: Series[]; feeds: Feeds | null; failed: boolean }>({ loading: true, manifest: null, all: [], feeds: null, failed: false })
  useEffect(() => {
    (async () => {
      try {
        const m: Manifest = await (await fetch(`${import.meta.env.BASE_URL}data/manifest.json`)).json()
        const feeds: Promise<Feeds | null> = m.feeds ? fetch(`${import.meta.env.BASE_URL}data/${m.feeds.path}`).then(r => r.json()).catch(() => null) : Promise.resolve(null)
        const docs = await Promise.all(Object.values(m.files ?? {}).map(async f => {
          try { return (await (await fetch(`${import.meta.env.BASE_URL}data/${f.path}`)).json()).series as Series[] } catch { return [] }
        }))
        setState({ loading: false, manifest: m, all: docs.flat(), feeds: await feeds, failed: false })
      } catch { setState({ loading: false, manifest: null, all: [], feeds: null, failed: true }) }
    })()
  }, [])
  const value = useMemo<Store>(() => {
    const idx = new Map(state.all.map(s => [s.id, s]))
    return {
      ...state, get: id => idx.get(id), wb: (code, iso = 'MYS') => idx.get(`WB.${code}.${iso}`),
      pick: (...ids) => ids.map(i => idx.get(i)).find(Boolean),
      family: prefix => state.all.filter(x => x.id.startsWith(prefix + '.')),
      lastIngest: state.manifest?.generatedAt ?? null,
    }
  }, [state])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
