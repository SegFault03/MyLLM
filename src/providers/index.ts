// Provider Index - Unified access to all providers
import { anthropicProvider } from './anthropic';
import { electronhubProvider } from './electronhub';
import { geminiProvider } from './gemini';
import { nvidiaNimProvider } from './nvidia-nim';
import { openaiProvider } from './openai';
import { openrouterProvider } from './openrouter';
import type { LLMProviderAdapter, ProviderId } from './types';

// Map of all available providers
const providers: Record<ProviderId, LLMProviderAdapter> = {
    openai: openaiProvider,
    openrouter: openrouterProvider,
    gemini: geminiProvider,
    anthropic: anthropicProvider,
    'nvidia-nim': nvidiaNimProvider,
    electronhub: electronhubProvider,
};

export function getProviderAdapter(id: ProviderId): LLMProviderAdapter {
    return providers[id];
}

export function getAllProviderAdapters(): LLMProviderAdapter[] {
    return Object.values(providers);
}

// Re-export types and registry
export * from './registry';
export * from './types';

