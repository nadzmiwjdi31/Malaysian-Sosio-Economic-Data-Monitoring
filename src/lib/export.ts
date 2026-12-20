import type { Series } from './types'

function download(name: string, blob: Blob) {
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
  if (!svg) return
  const { width, height } = svg.getBoundingClientRect()
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', String(width)); clone.setAttribute('height', String(height))
  const img = new Image()
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = width * 2; c.height = height * 2
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(2, 2); g.drawImage(img, 0, 0)
    c.toBlob(b => b && download(name + '.png', b))
  }
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
}
