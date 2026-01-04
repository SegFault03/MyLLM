// OpenAI Provider Adapter
import EventSource from 'react-native-sse';
import type { ChatChunk, ChatParams, LLMProviderAdapter, Model } from './types';

const BASE_URL = 'https://api.openai.com/v1';

// Default models - will be fetched dynamically when possible
const DEFAULT_MODELS: Model[] = [
    { id: 'gpt-4o', name: 'GPT-4o', providerId: 'openai', contextWindow: 128000 },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', providerId: 'openai', contextWindow: 128000 },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', providerId: 'openai', contextWindow: 128000 },
    { id: 'gpt-4', name: 'GPT-4', providerId: 'openai', contextWindow: 8192 },
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', providerId: 'openai', contextWindow: 16385 },
];

export const openaiProvider: LLMProviderAdapter = {
    id: 'openai',
    name: 'OpenAI',

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(`${BASE_URL}/models`, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                },
            });
            return response.ok;
        } catch {
            return false;
        }
    },

    async getModels(apiKey: string): Promise<Model[]> {
        try {
            const response = await fetch(`${BASE_URL}/models`, {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                },
            });

            if (!response.ok) {
                return DEFAULT_MODELS;
            }

            const data = await response.json();
            // Filter to only chat-capable models (exclude embeddings, whisper, tts, dall-e, etc.)
            const excludePatterns = ['embedding', 'whisper', 'tts', 'dall-e', 'davinci', 'babbage', 'ada', 'curie'];
            const chatModels = data.data
                .filter((m: { id: string }) =>
                    !excludePatterns.some(pattern => m.id.toLowerCase().includes(pattern)))
                .map((m: { id: string }) => ({
                    id: m.id,
                    name: m.id.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
                    providerId: 'openai' as const,
                }));

            return chatModels.length > 0 ? chatModels : DEFAULT_MODELS;
        } catch {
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

                    // Handle usage info at the end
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
                } catch (e) {
                    // Ignore parse errors for non-JSON events
                }
            });

            es.addEventListener('error', (event) => {
                cleanup();
                onChunk({ type: 'error', error: 'Stream error occurred' });
                reject(new Error('Stream error'));
            });
        });
    },
};
