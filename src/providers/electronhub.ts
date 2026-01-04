// ElectronHub Provider Adapter (OpenAI-compatible)
import EventSource from 'react-native-sse';
import type { ChatChunk, ChatParams, LLMProviderAdapter, Model } from './types';

const BASE_URL = 'https://api.electronhub.ai/v1';

// Comprehensive default models based on ElectronHub's offerings
const DEFAULT_MODELS: Model[] = [
    // OpenAI models
    { id: 'gpt-3.5-turbo', name: 'OpenAI: GPT-3.5 Turbo', providerId: 'electronhub', contextWindow: 4000 },
    { id: 'gpt-3.5-turbo-16k', name: 'OpenAI: GPT-3.5 Turbo 16k', providerId: 'electronhub', contextWindow: 16000 },
    { id: 'gpt-4', name: 'OpenAI: GPT-4', providerId: 'electronhub', contextWindow: 8000 },
    { id: 'gpt-4-turbo', name: 'OpenAI: GPT-4 Turbo', providerId: 'electronhub', contextWindow: 128000 },
    { id: 'gpt-4o', name: 'OpenAI: GPT-4o', providerId: 'electronhub', contextWindow: 128000 },
    { id: 'gpt-4o-mini', name: 'OpenAI: GPT-4o Mini', providerId: 'electronhub', contextWindow: 128000 },
    { id: 'o1-preview', name: 'OpenAI: o1 Preview', providerId: 'electronhub', contextWindow: 128000 },
    { id: 'o1-mini', name: 'OpenAI: o1 Mini', providerId: 'electronhub', contextWindow: 128000 },
    // Anthropic models
    { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', providerId: 'electronhub', contextWindow: 200000 },
    { id: 'claude-3-opus', name: 'Claude 3 Opus', providerId: 'electronhub', contextWindow: 200000 },
    { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', providerId: 'electronhub', contextWindow: 200000 },
    { id: 'claude-3-haiku', name: 'Claude 3 Haiku', providerId: 'electronhub', contextWindow: 200000 },
    // Google models
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', providerId: 'electronhub', contextWindow: 1000000 },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', providerId: 'electronhub', contextWindow: 1000000 },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', providerId: 'electronhub', contextWindow: 1000000 },
    // Meta Llama models
    { id: 'llama-3.1-70b', name: 'Llama 3.1 70B', providerId: 'electronhub', contextWindow: 131072 },
    { id: 'llama-3.1-405b', name: 'Llama 3.1 405B', providerId: 'electronhub', contextWindow: 131072 },
    { id: 'llama-3.2-90b-vision', name: 'Llama 3.2 90B Vision', providerId: 'electronhub', contextWindow: 131072 },
    // Mistral models
    { id: 'mistral-large', name: 'Mistral Large', providerId: 'electronhub', contextWindow: 128000 },
    { id: 'mistral-medium', name: 'Mistral Medium', providerId: 'electronhub', contextWindow: 32000 },
    { id: 'mixtral-8x7b', name: 'Mixtral 8x7B', providerId: 'electronhub', contextWindow: 32000 },
    // DeepSeek models
    { id: 'deepseek-chat', name: 'DeepSeek Chat', providerId: 'electronhub', contextWindow: 64000 },
    { id: 'deepseek-coder', name: 'DeepSeek Coder', providerId: 'electronhub', contextWindow: 64000 },
    // Qwen models
    { id: 'qwen-2.5-72b', name: 'Qwen 2.5 72B', providerId: 'electronhub', contextWindow: 131072 },
    { id: 'qwen-2.5-coder-32b', name: 'Qwen 2.5 Coder 32B', providerId: 'electronhub', contextWindow: 131072 },
];

export const electronhubProvider: LLMProviderAdapter = {
    id: 'electronhub',
    name: 'ElectronHub',

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(`${BASE_URL}/models`, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                },
            });
            // Accept any response that's not 401/403 as the key format might be valid
            // Some APIs return 404 for models endpoint but still work for chat
            return response.status !== 401 && response.status !== 403;
        } catch {
            // Network errors - assume key format is valid, will fail on actual use
            return true;
        }
    },

    async getModels(apiKey: string): Promise<Model[]> {
        try {
            // Try with auth first
            let response = await fetch(`${BASE_URL}/models`, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                },
            });

            // If auth fails, try without (some APIs return all models publicly)
            if (!response.ok && response.status === 401) {
                response = await fetch(`${BASE_URL}/models`);
            }

            if (!response.ok) {
                console.log('ElectronHub models fetch failed:', response.status);
                return DEFAULT_MODELS;
            }

            const data = await response.json();

            // Handle both array and object with data property
            const modelsArray = Array.isArray(data) ? data : (data.data || []);

            const models: Model[] = modelsArray
                .map((m: { id: string; name?: string; tokens?: number }) => ({
                    id: m.id,
                    name: m.name || m.id,
                    providerId: 'electronhub' as const,
                    contextWindow: m.tokens,
                }));

            console.log(`ElectronHub loaded ${models.length} models`);
            return models.length > 0 ? models : DEFAULT_MODELS;
        } catch (error) {
            console.log('ElectronHub getModels error:', error);
            return DEFAULT_MODELS;
        }
    },

    async chat(
        apiKey: string,
        params: ChatParams,
        onChunk: (chunk: ChatChunk) => void,
        signal?: AbortSignal
    ): Promise<void> {
        return new Promise((resolve, reject) => {
            const es = new EventSource(`${BASE_URL}/chat/completions`, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                method: 'POST',
                body: JSON.stringify({
                    model: params.model,
                    messages: params.messages,
                    stream: true,
                    max_tokens: params.maxTokens,
                    temperature: params.temperature,
                }),
            });

            const cleanup = () => {
                es.close();
            };

            if (signal) {
                signal.addEventListener('abort', () => {
                    cleanup();
                    reject(new Error('Aborted'));
                });
            }

            es.addEventListener('message', (event) => {
                if (event.data === '[DONE]') {
                    onChunk({ type: 'done' });
                    cleanup();
                    resolve();
                    return;
                }

                try {
                    if (!event.data) return;
                    const data = JSON.parse(event.data);
                    const content = data.choices?.[0]?.delta?.content;

                    if (content) {
                        onChunk({ type: 'content', content });
                    }

                    if (data.usage) {
                        onChunk({
                            type: 'done',
                            usage: {
                                promptTokens: data.usage.prompt_tokens,
                                completionTokens: data.usage.completion_tokens,
                                totalTokens: data.usage.total_tokens,
                            },
                        });
                    }
                } catch {
                    // Ignore parse errors
                }
            });

            es.addEventListener('error', () => {
                cleanup();
                onChunk({ type: 'error', error: 'Stream error occurred' });
                reject(new Error('Stream error'));
            });
        });
    },
};
