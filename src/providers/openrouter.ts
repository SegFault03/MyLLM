// OpenRouter Provider Adapter (OpenAI-compatible)
import EventSource from 'react-native-sse';
import type { ChatChunk, ChatParams, LLMProviderAdapter, Model } from './types';

const BASE_URL = 'https://openrouter.ai/api/v1';

// Popular models on OpenRouter
const DEFAULT_MODELS: Model[] = [
    { id: 'openai/gpt-4o', name: 'GPT-4o (OpenAI)', providerId: 'openrouter' },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', providerId: 'openrouter' },
    { id: 'google/gemini-pro-1.5', name: 'Gemini Pro 1.5', providerId: 'openrouter' },
    { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', providerId: 'openrouter' },
    { id: 'mistralai/mistral-large', name: 'Mistral Large', providerId: 'openrouter' },
    { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat', providerId: 'openrouter' },
];

export const openrouterProvider: LLMProviderAdapter = {
    id: 'openrouter',
    name: 'OpenRouter',

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(`${BASE_URL}/auth/key`, {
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
                .map((m: { id: string; name?: string; context_length?: number }) => ({
                    id: m.id,
                    name: m.name || m.id,
                    providerId: 'openrouter' as const,
                    contextWindow: m.context_length,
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
                    'HTTP-Referer': 'https://github.com/myllm-app',
                    'X-Title': 'MyLLM',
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
