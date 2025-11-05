import { NextResponse } from 'next/server';
import { callProvidersParallel } from '../../../lib/callProviders';
import { ProviderKey } from '../../../lib/providers';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prompt: string = body?.prompt ?? '';
    const selections: { provider: ProviderKey; model: string }[] = Array.isArray(body?.selections) ? body.selections : [];
    if (!prompt || selections.length === 0) {
      return NextResponse.json({ error: 'Missing prompt or selections' }, { status: 400 });
    }

    const results = await callProvidersParallel(selections.map(s => ({ provider: s.provider, model: s.model, prompt })));
    return NextResponse.json({ results });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Unknown error' }, { status: 500 });
  }
}
