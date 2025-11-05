import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

type Input = { prompt: string; answers: { provider: string; model: string; text: string }[] };

function summarizeHeuristic(prompt: string, answers: { provider: string; model: string; text: string }[]) {
  const cleaned = answers.map(a => a.text).filter(Boolean);
  const joined = cleaned.join('\n\n');
  const sentences = joined
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean);

  const freq = new Map<string, number>();
  for (const s of sentences) {
    const key = s.toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, 140);
    freq.set(key, (freq.get(key) ?? 0) + 1);
  }
  const ranked = sentences
    .map(s => ({ s, score: freq.get(s.toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, 140)) ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(r => r.s);

  const bullets = ranked.map(s => `- ${s}`).join('\n');
  const providers = answers.map(a => `${a.provider}:${a.model}`).join(', ');

  const final = `Super Answer (consensus synthesis)\n\nPrompt:\n${prompt}\n\nConsensus Highlights:\n${bullets}\n\nIntegrated Explanation:\n${ranked.join(' ')}\n\nModels consulted: ${providers}`;
  return final;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Input;
    const prompt = body?.prompt ?? '';
    const answers = Array.isArray(body?.answers) ? body.answers : [];
    if (!prompt || answers.length === 0) {
      return NextResponse.json({ error: 'Missing prompt or answers' }, { status: 400 });
    }

    // Heuristic merge; avoids extra API calls
    const text = summarizeHeuristic(prompt, answers);
    return NextResponse.json({ text });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 });
  }
}
