import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const S = await vite.ssrLoadModule('/src/lib/stats.ts')
const { buildSummary } = await vite.ssrLoadModule('/src/lib/summary.ts')

const series = (id, obs, unit = 'RM') => ({ id, title: id, unit, obs: Object.entries(obs).map(([p, v]) => ({ p, v })) })
const text = (...list) => buildSummary((...ids) => ids.map(i => list.find(s => s.id === i)).find(Boolean)).map(x => x.text).join(' ')

test('no data gives no sentences', () => assert.equal(text(), ''))
test('GDP verb follows the sign', () => {
  assert.match(text(series('dosm.gdp_real.yoy', { '2020-Q2': -17.1 })), /contracted 17\.1%/)
  assert.match(text(series('dosm.gdp_real.yoy', { '2026-Q3': 5.2 })), /grew 5\.2%/)
})
test('wage verb follows the sign', () => {
  assert.match(text(series('dosm.wages.median', { 2019: 2442, 2020: 2062 })), /wages fell 15\.6%/)
  assert.match(text(series('dosm.wages.median', { 2022: 2424, 2023: 2602 })), /wages rose 7\.3%/)
})
test('trade sentence', () => {
  const t = text(series('dosm.trade.exports.overall', { '2025-11': 100e9, '2026-11': 175.4e9 }), series('dosm.trade.imports.overall', { '2026-11': 180e9 }))
  assert.match(t, /deficit of RM4\.6bn; exports rose 75\.4% y\/y/)
})
test('year-on-year skips periods with no base', () => {
  assert.deepEqual(S.yoyOf(series('x', { '2025-01': 100, '2026-01': 110, '2026-02': 120 })).obs.map(o => [o.p, Math.round(o.v)]), [['2026-01', 10]])
})
test('annual average needs all 12 months', () => assert.equal(S.annualAvg(series('x', { '2026-01': 1, '2026-02': 2 })), undefined))
test('axis ticks are round and cover the data', () => {
  assert.deepEqual(S.niceTicks(-16.9, 18.2), [-20, -10, 0, 10, 20])
  assert.deepEqual(S.niceTicks(2.8, 5.3), [2, 3, 4, 5, 6])
  for (const [a, b] of [[67.4, 71], [0, 2.01e12], [5, 5], [-6.7, -2.9]]) { const t = S.niceTicks(a, b); assert.ok(t[0] <= a && t.at(-1) >= b && t.length < 9, String(t)) }
})
