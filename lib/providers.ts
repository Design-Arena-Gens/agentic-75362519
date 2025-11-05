export type ProviderKey = 'openai' | 'anthropic' | 'google';

export interface ProviderModel {
  provider: ProviderKey;
  model: string;
  displayName: string;
}

export const PROVIDERS: Record<ProviderKey, { name: string; models: ProviderModel[]; envKey: string }> = {
  openai: {
    name: 'OpenAI',
    envKey: 'OPENAI_API_KEY',
    models: [
      { provider: 'openai', model: 'gpt-4o-mini', displayName: 'GPT-4o mini' },
      { provider: 'openai', model: 'gpt-4.1-mini', displayName: 'GPT-4.1 mini' }
    ]
  },
  anthropic: {
    name: 'Anthropic',
    envKey: 'ANTHROPIC_API_KEY',
    models: [
      { provider: 'anthropic', model: 'claude-3-5-sonnet-20240620', displayName: 'Claude 3.5 Sonnet' },
      { provider: 'anthropic', model: 'claude-3-5-haiku-20241022', displayName: 'Claude 3.5 Haiku' }
    ]
  },
  google: {
    name: 'Google',
    envKey: 'GOOGLE_API_KEY',
    models: [
      { provider: 'google', model: 'gemini-1.5-flash', displayName: 'Gemini 1.5 Flash' },
      { provider: 'google', model: 'gemini-1.5-pro', displayName: 'Gemini 1.5 Pro' }
    ]
  }
};

export const DEFAULT_SELECTION: ProviderModel[] = [
  PROVIDERS.openai.models[0],
  PROVIDERS.anthropic.models[0],
  PROVIDERS.google.models[0]
];
