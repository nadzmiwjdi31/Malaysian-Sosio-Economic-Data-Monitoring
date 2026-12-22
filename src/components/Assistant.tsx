import { useEffect, useState } from 'react'
import { useData } from '../lib/data'
import { Icon } from './icons'
import { retrieve, type Evidence } from '../lib/retrieve'

const EXAMPLES = ['How dependent is Malaysia\'s export sector on China and the United States?', 'How does Malaysia compare with Vietnam in attracting foreign investment?', 'What are the main structural weaknesses of Malaysia\'s economy?', 'Why is GDP growing while household purchasing power is under pressure?', 'What are the economic implications of the National Energy Transition Roadmap?']
interface Answer { q: string; evidence: Evidence[]; llm?: string; llmError?: string }

export function Assistant({ onClose }: { onClose: () => void }) {
  const { all } = useData()
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [answers, setAnswers] = useState<Answer[]>([])
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [onClose])
  async function ask(text: string) {
    if (!text.trim()) return
    const evidence = retrieve(text, all)
    setBusy(true); setQ('')
    let llm: string | undefined, llmError: string | undefined
    try {
      const r = await fetch('/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: text, evidence }) })
      if (r.ok) llm = (await r.json()).answer; else llmError = 'Written synthesis is not available here; showing retrieved evidence only.'
    } catch { llmError = 'Written synthesis is not available here; showing retrieved evidence only.' }
    setAnswers(a => [{ q: text, evidence, llm, llmError }, ...a]); setBusy(false)
  }
  const tag: Record<string, string> = { data: 'Fact, ingested data', registry: 'Fact, registry (see verify note)', perspective: 'Interpretation, one of several', gap: 'Limitation' }
  return (
    <aside role="dialog" aria-label="Analyst assistant" className="fixed bottom-0 right-0 top-0 z-30 flex w-full max-w-[460px] flex-col border-l border-navy bg-white ">
      <div className="flex items-center justify-between bg-navy px-3 py-2 text-white"><b className="text-[13px]">Analyst assistant</b><button autoFocus aria-label="Close assistant" className="p-1 hover:bg-navy-2" onClick={onClose}><Icon name="close" /></button></div>
      <div className="flex-1 space-y-3 overflow-auto p-3 text-[12.5px]">
        <p className="text-muted">Answers are assembled only from ingested datasets and the verified-status registries. Facts, interpretations and limitations are labelled separately. It does not invent statistics or attribute opinions to researchers.</p>
        {!answers.length && <div className="space-y-1">{EXAMPLES.map(e => <button key={e} onClick={() => ask(e)} className="block w-full border border-line p-1.5 text-left hover:border-accent">{e}</button>)}</div>}
        {answers.map((a, i) => (
          <div key={i} className="border border-line">
            <div className="bg-paper p-2 font-semibold text-navy">{a.q}</div>
            {a.llm && <div className="whitespace-pre-wrap border-b border-line p-2">{a.llm}<div className="mt-1 text-[11px] text-muted">Synthesised by an LLM from the evidence below only.</div></div>}
            <ul className="space-y-1.5 p-2">{a.evidence.map((e, j) => (
              <li key={j}><span className={`mr-1 text-[11px] font-semibold ${e.kind === 'gap' ? 'text-warn' : e.kind === 'perspective' ? 'text-violet-700' : 'text-pos'}`}>{tag[e.kind]}.</span>{e.text}
                {e.cite && <> <a className="link" href={e.cite.url} target="_blank" rel="noreferrer">[{e.cite.label}]</a></>}</li>))}</ul>
            {a.llmError && <div className="border-t border-line p-2 text-[11px] text-muted">{a.llmError}</div>}
          </div>))}
        {busy && <div className="text-muted">Retrieving…</div>}
      </div>
      <form className="flex gap-1 border-t border-line p-2" onSubmit={e => { e.preventDefault(); ask(q) }}>
        <input value={q} onChange={e => setQ(e.target.value)} aria-label="Your question" placeholder="Ask about Malaysia's economy…" className="min-w-0 flex-1 border border-line px-2 py-1.5" />
        <button className="bg-navy px-3 text-white">Ask</button>
      </form>
    </aside>
  )
}
