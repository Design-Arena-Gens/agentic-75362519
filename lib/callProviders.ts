import { ProviderKey } from './providers';

type CallArgs = { provider: ProviderKey; model: string; prompt: string };

export interface ProviderResult {
  provider: ProviderKey;
  model: string;
  ok: boolean;
  text: string;
  durationMs: number;
  error?: string;
}

function nowMs() { return performance.now(); }

export async function callProvider({ provider, model, prompt }: CallArgs): Promise<ProviderResult> {
  const start = nowMs();
  try {
    if (provider === 'openai') {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) throw new Error('Missing OPENAI_API_KEY');
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: 'You are a helpful, expert assistant. Use clear, structured answers.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.6
        })
      });
      if (!resp.ok) {
        const err = await resp.text();
        throw new Error(`OpenAI ${resp.status}: ${err}`);
      }
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content ?? '';
      return { provider, model, ok: true, text, durationMs: nowMs() - start };
    }

    if (provider === 'anthropic') {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) throw new Error('Missing ANTHROPIC_API_KEY');
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model,
          max_tokens: 2048,
          system: 'You are a helpful, expert assistant. Use clear, structured answers.',
          messages: [{ role: 'user', content: prompt }]
        })
      });
      if (!resp.ok) {
        const err = await resp.text();
        throw new Error(`Anthropic ${resp.status}: ${err}`);
      }
      const data = await resp.json();
      const text: string = Array.isArray(data?.content)
        ? data.content.map((c: any) => c?.text ?? '').join('\n')
        : (data?.content ?? '');
      return { provider, model, ok: true, text, durationMs: nowMs() - start };
    }

    if (provider === 'google') {
      const apiKey = process.env.GOOGLE_API_KEY;
      if (!apiKey) throw new Error('Missing GOOGLE_API_KEY');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });
      if (!resp.ok) {
        const err = await resp.text();
        throw new Error(`Google ${resp.status}: ${err}`);
      }
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('\n') ?? '';
      return { provider, model, ok: true, text, durationMs: nowMs() - start };
    }

    throw new Error(`Unsupported provider: ${provider}`);
  } catch (e: any) {
    return { provider, model, ok: false, text: '', durationMs: nowMs() - start, error: e?.message ?? String(e) };
  }
}

export async function callProvidersParallel(calls: CallArgs[]): Promise<ProviderResult[]> {
  const results = await Promise.all(calls.map(callProvider));
  return results;
}
