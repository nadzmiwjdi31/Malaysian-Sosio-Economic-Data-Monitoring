// Minimal API + static server. Keeps secrets server-side: ANTHROPIC_API_KEY is read from the environment only.
//   GET  /api/datasets   -> manifest + series catalogue (no keys involved)
//   POST /api/assistant  -> { question, evidence[] } => { answer }  (LLM synthesis restricted to supplied evidence)
// The frontend works without this server; the assistant then returns the retrieved evidence only.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const PORT = process.env.PORT || 8787
const MODEL = process.env.ASSISTANT_MODEL || 'claude-sonnet-5-5'
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }

const SYSTEM = `You are an economic analyst assistant for a Malaysia dashboard. Use ONLY the numbered EVIDENCE items supplied.
Rules: never invent statistics, quotations, dates or researcher opinions. Cite evidence items as [n]. Separate "Facts" from "Interpretation".
Where evidence shows several perspectives, present them side by side without picking a winner. State data limitations and say clearly when the evidence cannot answer the question.`

async function assistant(body) {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return [503, { error: 'ANTHROPIC_API_KEY not configured on the server' }]
  const { question, evidence } = body
  if (typeof question !== 'string' || !Array.isArray(evidence) || question.length > 1000) return [400, { error: 'bad request' }]
  const ev = evidence.slice(0, 40).map((e, i) => `[${i + 1}] (${String(e.kind)}) ${String(e.text).slice(0, 1200)}${e.cite ? ` — ${e.cite.label} ${e.cite.url}` : ''}`).join('\n')
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 900, system: SYSTEM, messages: [{ role: 'user', content: `EVIDENCE:\n${ev}\n\nQUESTION: ${question}` }] }),
  })
  if (!r.ok) return [502, { error: `upstream ${r.status}` }]
  const j = await r.json()
  return [200, { answer: j.content?.map(c => c.text).join('') ?? '' }]
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x')
    if (url.pathname === '/api/assistant' && req.method === 'POST') {
      let raw = ''; for await (const c of req) { raw += c; if (raw.length > 200_000) throw new Error('too large') }
      const [code, out] = await assistant(JSON.parse(raw)); res.writeHead(code, { 'content-type': 'application/json' }); return res.end(JSON.stringify(out))
    }
    if (url.pathname === '/api/datasets') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(fs.readFileSync(path.join(ROOT, 'public/data/manifest.json'))) }
    const dist = path.join(ROOT, 'dist'); let f = path.normalize(path.join(dist, url.pathname === '/' ? 'index.html' : url.pathname))
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, 'index.html')
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res)
  } catch (e) { res.writeHead(500); res.end(String(e.message)) }
}).listen(PORT, () => console.log(`MESID server on :${PORT}`))
