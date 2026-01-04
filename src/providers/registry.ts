// Provider Registry - All available LLM providers
import type { Provider, ProviderId } from './types';

export const PROVIDERS: Record<ProviderId, Provider> = {
    openai: {
        id: 'openai',
        name: 'OpenAI',
        description: 'GPT-4, GPT-4 Turbo, GPT-3.5 Turbo and more',
        baseUrl: 'https://api.openai.com/v1',
        docsUrl: 'https://platform.openai.com/docs/api-reference',
        iconName: 'logo-electron', // Placeholder icon
        supportsStreaming: true,
        isOpenAICompatible: true,
    },
    openrouter: {
        id: 'openrouter',
        name: 'OpenRouter',
        description: '400+ models from multiple providers',
        baseUrl: 'https://openrouter.ai/api/v1',
        docsUrl: 'https://openrouter.ai/docs',
        iconName: 'git-network',
        supportsStreaming: true,
        isOpenAICompatible: true,
    },
    gemini: {
        id: 'gemini',
        name: 'Google AI Studio',
        description: 'Gemini Pro, Gemini Flash and more',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        docsUrl: 'https://ai.google.dev/docs',
        iconName: 'sparkles',
        supportsStreaming: true,
        isOpenAICompatible: false,
    },
    anthropic: {
        id: 'anthropic',
        name: 'Anthropic',
        description: 'Claude 3.5 Sonnet, Claude 3 Opus and more',
        baseUrl: 'https://api.anthropic.com/v1',
        docsUrl: 'https://docs.anthropic.com',
        iconName: 'planet',
        supportsStreaming: true,
        isOpenAICompatible: false,
    },
    'nvidia-nim': {
        id: 'nvidia-nim',
        name: 'NVIDIA NIM',
        description: 'GPU-optimized LLM inference',
        baseUrl: 'https://integrate.api.nvidia.com/v1',
        docsUrl: 'https://docs.api.nvidia.com',
        iconName: 'hardware-chip',
        supportsStreaming: true,
        isOpenAICompatible: true,
    },
    electronhub: {
        id: 'electronhub',
        name: 'ElectronHub',
        description: '300+ AI models with unified API',
        baseUrl: 'https://api.electronhub.top/v1',
        docsUrl: 'https://docs.electronhub.top',
        iconName: 'flash',
        supportsStreaming: true,
        isOpenAICompatible: true,
    },
};

export function getProvider(id: ProviderId): Provider {
    return PROVIDERS[id];
}

export function getAllProviders(): Provider[] {
    return Object.values(PROVIDERS);
}
