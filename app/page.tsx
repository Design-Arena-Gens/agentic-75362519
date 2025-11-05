"use client";

import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { DEFAULT_SELECTION, PROVIDERS, ProviderKey, ProviderModel } from '../lib/providers';

type Result = {
  provider: ProviderKey;
  model: string;
  ok: boolean;
  text: string;
  durationMs: number;
  error?: string;
};

type ConversationItem = {
  id: string;
  prompt: string;
  selections: ProviderModel[];
  results: Result[];
  superText?: string;
  createdAt: number;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [selections, setSelections] = useState<ProviderModel[]>(DEFAULT_SELECTION);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);
  const [superMode, setSuperMode] = useState(true);
  const [superText, setSuperText] = useState<string | null>(null);
  const [history, setHistory] = useState<ConversationItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try { return JSON.parse(localStorage.getItem('arena:history') || '[]'); } catch { return []; }
  });

  const envAvailability = useMemo(() => {
    return Object.entries(PROVIDERS).reduce<Record<ProviderKey, boolean>>((acc, [key, v]) => {
      acc[key as ProviderKey] = true; // unknown at client; assume true for UI
      return acc;
    }, { openai: true, anthropic: true, google: true });
  }, []);

  function toggleSelection(model: ProviderModel, checked: boolean) {
    setResults(null); setSuperText(null);
    setSelections(prev => checked ? [...prev.filter(m => m.provider !== model.provider || m.model !== model.model), model] : prev.filter(m => !(m.provider === model.provider && m.model === model.model)));
  }

  async function runQuery() {
    if (!prompt.trim() || selections.length === 0) return;
    setLoading(true); setResults(null); setSuperText(null);
    try {
      const resp = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, selections: selections.map(s => ({ provider: s.provider, model: s.model })) })
      });
      const data = await resp.json();
      const r: Result[] = data?.results ?? [];
      setResults(r);
      if (superMode && r.length > 0) {
        const sresp = await fetch('/api/super', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, answers: r.map(x => ({ provider: x.provider, model: x.model, text: x.text })) })
        });
        const sdata = await sresp.json();
        setSuperText(sdata?.text ?? null);
      }
      const item: ConversationItem = {
        id: crypto.randomUUID(), prompt, selections, results: r, superText: superMode ? (superText ?? undefined) : undefined, createdAt: Date.now()
      };
      setHistory(prev => {
        const next = [item, ...prev].slice(0, 25);
        localStorage.setItem('arena:history', JSON.stringify(next));
        return next;
      });
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
  }

  return (
    <div className="grid" style={{ gap: 16 }}>
      <section className="card controls">
        <div className="section-title">Ask multiple AIs</div>
        <textarea className="input" rows={5} placeholder="Ask anything..." value={prompt} onChange={e => setPrompt(e.target.value)} />
        <div className="controls-row">
          <label className="badge"><input type="checkbox" checked={superMode} onChange={e => setSuperMode(e.target.checked)} /> Super AI mode</label>
          <button className="btn ghost" onClick={() => setPrompt('')} disabled={loading}>Clear</button>
          <button className="btn primary" onClick={runQuery} disabled={loading || !prompt.trim() || selections.length === 0}>{loading ? 'Thinking?' : 'Ask'}</button>
        </div>
      </section>

      <section className="card">
        <div className="section-title">Models</div>
        <div className="grid grid-cols-3">
          {Object.entries(PROVIDERS).map(([key, p]) => (
            <div key={key} className="provider-tile card" style={{ padding: 12 }}>
              <div className="provider-header">
                <div className="label">{p.name}</div>
                <span className="badge small">{envAvailability[key as ProviderKey] ? 'Available' : 'Unavailable'}</span>
              </div>
              <hr className="sep" />
              <div className="grid" style={{ gap: 8 }}>
                {p.models.map(m => {
                  const checked = selections.some(s => s.provider === m.provider && s.model === m.model);
                  return (
                    <label key={m.model} className="controls-row" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{m.displayName}</div>
                        <div className="small" style={{ opacity: 0.7 }}>{m.model}</div>
                      </div>
                      <input type="checkbox" checked={checked} onChange={e => toggleSelection(m, e.target.checked)} />
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {superMode && superText && (
        <section className="card">
          <div className="controls-row" style={{ justifyContent: 'space-between' }}>
            <div className="section-title">Super AI Answer</div>
            <div className="controls-row">
              <button className="btn ghost" onClick={() => copy(superText)}>Copy</button>
            </div>
          </div>
          <div className="response">
            <ReactMarkdown>{superText}</ReactMarkdown>
          </div>
        </section>
      )}

      {results && (
        <section className="grid grid-cols-3">
          {results.map((r) => (
            <div key={r.provider + r.model} className="card">
              <div className="controls-row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="label">{PROVIDERS[r.provider].name}</div>
                  <div style={{ fontWeight: 700 }}>{r.model}</div>
                </div>
                <div className="kv small">
                  <div className="k">Status</div><div>{r.ok ? 'OK' : 'Error'}</div>
                  <div className="k">Time</div><div>{Math.round(r.durationMs)} ms</div>
                </div>
              </div>
              <hr className="sep" />
              {!r.ok && <div className="response" style={{ color: 'crimson' }}>{r.error}</div>}
              {r.ok && (
                <>
                  <div className="response"><ReactMarkdown>{r.text}</ReactMarkdown></div>
                  <div className="controls-row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
                    <button className="btn ghost" onClick={() => copy(r.text)}>Copy</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </section>
      )}

      {history.length > 0 && (
        <section className="card">
          <div className="section-title">History</div>
          <div className="grid" style={{ gap: 10 }}>
            {history.map(h => (
              <div key={h.id} className="card" style={{ padding: 12 }}>
                <div className="small" style={{ opacity: 0.8 }}>{new Date(h.createdAt).toLocaleString()}</div>
                <div style={{ fontWeight: 700, marginTop: 6 }}>{h.prompt}</div>
                <div className="small" style={{ marginTop: 6 }}>
                  {h.selections.map(s => `${s.provider}:${s.model}`).join(' | ')}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
