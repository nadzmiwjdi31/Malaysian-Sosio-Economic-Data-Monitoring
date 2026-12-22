import type { Series } from './types'

interface Saver { save(r: { filename: string; data: Blob }): Promise<unknown> }
type Host = { claude?: { use?: (n: string) => Promise<Saver | null> } }
let saver: Saver | null = null
// claude.ai blocks ordinary downloads inside a hosted page and offers this instead; elsewhere it is absent.
void (globalThis as Host).claude?.use?.('downloads').then(s => { saver = s }, () => {})

function download(name: string, blob: Blob) {
  if (saver) { saver.save({ filename: name, data: blob }).catch(() => {}); return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function csvOf(series: Series[]) {
  const head = ['series_id', 'title', 'country', 'period', 'value', 'unit', 'status', 'measure', 'change_basis', 'source', 'source_url', 'source_updated', 'retrieved_at']
  const q = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""')}"`
  const rows = series.flatMap(s => s.obs.map(o => [s.id, s.title, s.country, o.p, o.v, s.unit, o.s ?? s.status, s.measure, s.changeBasis, s.source.name, s.source.url, s.sourceUpdated ?? '', s.retrievedAt].map(q).join(',')))
  return [head.join(','), ...rows].join('\n')
}
export const downloadCsv = (name: string, series: Series[]) => download(name + '.csv', new Blob([csvOf(series)], { type: 'text/csv' }))
export const downloadText = (name: string, text: string) => download(name, new Blob([text], { type: 'text/plain' }))
export function downloadPng(container: HTMLElement | null, name: string) {
  const svg = container?.querySelector('svg.recharts-surface') as SVGSVGElement | null
  if (!svg || !container) return
  const keys = [...container.querySelectorAll('ul:first-of-type > li')].slice(0, 9).map(li => ({ text: li.textContent ?? '', color: getComputedStyle(li.querySelector('span')!).backgroundColor }))
  const { width, height } = svg.getBoundingClientRect()
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', String(width)); clone.setAttribute('height', String(height)); clone.setAttribute('font-family', 'sans-serif'); clone.setAttribute('font-size', '11')
  const keyH = keys.length ? 18 * Math.ceil(keys.length / 3) + 6 : 0
  const img = new Image()
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = width * 2; c.height = (height + keyH) * 2
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(2, 2); 
    g.font = '12px sans-serif'
    keys.forEach((k, i) => { const x = 8 + (i % 3) * (width / 3), y = 14 + 18 * Math.floor(i / 3); g.fillStyle = k.color; g.fillRect(x, y - 5, 14, 3); g.fillStyle = '#1b2430'; g.fillText(k.text, x + 20, y, width / 3 - 28) })
    g.drawImage(img, 0, keyH)
    c.toBlob(b => b && download(name + '.png', b))
  }
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
}
