// NVIDIA NIM Provider Adapter (OpenAI-compatible)
import EventSource from 'react-native-sse';
import type { ChatChunk, ChatParams, LLMProviderAdapter, Model } from './types';

const BASE_URL = 'https://integrate.api.nvidia.com/v1';

const DEFAULT_MODELS: Model[] = [
    { id: 'nvidia/llama-3.1-nemotron-70b-instruct', name: 'Llama 3.1 Nemotron 70B', providerId: 'nvidia-nim' },
    { id: 'meta/llama-3.1-405b-instruct', name: 'Llama 3.1 405B', providerId: 'nvidia-nim' },
    { id: 'meta/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', providerId: 'nvidia-nim' },
    { id: 'meta/llama-3.1-8b-instruct', name: 'Llama 3.1 8B', providerId: 'nvidia-nim' },
    { id: 'mistralai/mixtral-8x22b-instruct-v0.1', name: 'Mixtral 8x22B', providerId: 'nvidia-nim' },
];

export const nvidiaNimProvider: LLMProviderAdapter = {
    id: 'nvidia-nim',
    name: 'NVIDIA NIM',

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
            const models: Model[] = data.data
                .filter((m: { id: string }) => !m.id.includes('embed'))
                .map((m: { id: string }) => ({
                    id: m.id,
                    name: m.id.split('/').pop()?.replace(/-/g, ' ') || m.id,
                    providerId: 'nvidia-nim' as const,
                }));

            return models.length > 0 ? models : DEFAULT_MODELS;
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
                    max_tokens: params.maxTokens || 1024,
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
