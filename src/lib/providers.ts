/**
 * AI providers supported by L’Atelier du jour. Both expose an OpenAI-compatible
 * chat completions endpoint, so the same prompts and parsers work for both.
 */
export type ProviderId = 'deepseek' | 'openrouter';

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  /** Model name sent to the provider's API. */
  model: string;
  url: string;
  keyPlaceholder: string;
  keyUrl: string;
  keyUrlLabel: string;
  /** Short description shown in the key dialog provider picker. */
  description: string;
}

/** Direct DeepSeek API model (platform.deepseek.com). */
export const DEEPSEEK_MODEL = 'deepseek-flash';
/** OpenRouter model name. */
export const OPENROUTER_MODEL = 'deepseek/deepseek-v4.1-flash-1214';

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    model: DEEPSEEK_MODEL,
    url: 'https://api.deepseek.com/chat/completions',
    keyPlaceholder: 'sk-…',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyUrlLabel: 'Créer une clé sur DeepSeek',
    description: 'Clé API de platform.deepseek.com · modèle deepseek-flash',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    model: OPENROUTER_MODEL,
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keyPlaceholder: 'sk-or-v1-…',
    keyUrl: 'https://openrouter.ai/keys',
    keyUrlLabel: 'Créer une clé sur OpenRouter',
    description: 'Clé API de openrouter.ai · modèle deepseek/deepseek-v4.1-flash-1214',
  },
};

export const PROVIDER_ORDER: readonly ProviderId[] = ['deepseek', 'openrouter'];

export function isProviderId(value: unknown): value is ProviderId {
  return value === 'deepseek' || value === 'openrouter';
}

/** OpenRouter keys start with `sk-or-`; any other key is treated as DeepSeek. */
export function inferProviderFromKey(key: string): ProviderId {
  return key.trim().startsWith('sk-or-') ? 'openrouter' : 'deepseek';
}
