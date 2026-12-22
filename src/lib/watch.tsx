import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
const Ctx = createContext<{ list: string[]; toggle: (id: string) => void }>({ list: [], toggle: () => {} })
export const useWatch = () => useContext(Ctx)
export function WatchProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('mesid.watch') ?? '[]') } catch { return [] } })
  useEffect(() => { try { localStorage.setItem('mesid.watch', JSON.stringify(list)) } catch { /* storage blocked: kept for this visit only */ } }, [list])
  return <Ctx.Provider value={{ list, toggle: id => setList(l => (l.includes(id) ? l.filter(x => x !== id) : [...l, id])) }}>{children}</Ctx.Provider>
}
