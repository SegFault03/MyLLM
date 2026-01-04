// Anthropic Claude Provider Adapter
import EventSource from 'react-native-sse';
import type { ChatChunk, ChatParams, LLMProviderAdapter, Model } from './types';

const BASE_URL = 'https://api.anthropic.com/v1';
const ANTHROPIC_VERSION = '2023-06-01';

const DEFAULT_MODELS: Model[] = [
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', providerId: 'anthropic', contextWindow: 200000 },
    { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', providerId: 'anthropic', contextWindow: 200000 },
    { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', providerId: 'anthropic', contextWindow: 200000 },
    { id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet', providerId: 'anthropic', contextWindow: 200000 },
    { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', providerId: 'anthropic', contextWindow: 200000 },
];

// Extract system message and convert to Anthropic format
function convertToAnthropicFormat(messages: ChatParams['messages']) {
    let system: string | undefined;
    const anthropicMessages: { role: 'user' | 'assistant'; content: string }[] = [];

    for (const msg of messages) {
        if (msg.role === 'system') {
            system = msg.content;
        } else {
            anthropicMessages.push({
                role: msg.role as 'user' | 'assistant',
                content: msg.content,
            });
        }
    }

    return { system, messages: anthropicMessages };
}

export const anthropicProvider: LLMProviderAdapter = {
    id: 'anthropic',
    name: 'Anthropic',

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            // Anthropic doesn't have a simple validate endpoint, so we try a minimal request
            const response = await fetch(`${BASE_URL}/messages`, {
                method: 'POST',
                headers: {
                    'x-api-key': apiKey,
                    'anthropic-version': ANTHROPIC_VERSION,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'claude-3-haiku-20240307',
                    max_tokens: 1,
                    messages: [{ role: 'user', content: 'Hi' }],
                }),
            });
            // Any 2xx or 4xx (except 401) means the key format is valid
            return response.status !== 401;
        } catch {
            return false;
        }
    },

    async getModels(_apiKey: string): Promise<Model[]> {
        // Anthropic doesn't provide a models endpoint, return defaults
        return DEFAULT_MODELS;
    },

    async chat(
        apiKey: string,
        params: ChatParams,
        onChunk: (chunk: ChatChunk) => void,
        signal?: AbortSignal
    ): Promise<void> {
        const { system, messages } = convertToAnthropicFormat(params.messages);

        return new Promise((resolve, reject) => {
            const es = new EventSource(`${BASE_URL}/messages`, {
                headers: {
                    'x-api-key': apiKey,
                    'anthropic-version': ANTHROPIC_VERSION,
                    'Content-Type': 'application/json',
                },
                method: 'POST',
                body: JSON.stringify({
                    model: params.model,
                    messages,
                    system,
                    stream: true,
                    max_tokens: params.maxTokens || 4096,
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
                try {
                    if (!event.data) return;
                    const data = JSON.parse(event.data);

                    // Handle different event types from Anthropic
                    switch (data.type) {
                        case 'content_block_delta':
                            if (data.delta?.text) {
                                onChunk({ type: 'content', content: data.delta.text });
                            }
                            break;

                        case 'message_delta':
                            if (data.usage) {
                                onChunk({
                                    type: 'done',
                                    usage: {
                                        promptTokens: 0, // Not provided in delta
                                        completionTokens: data.usage.output_tokens || 0,
                                        totalTokens: data.usage.output_tokens || 0,
                                    },
                                });
                            }
                            break;

                        case 'message_stop':
                            onChunk({ type: 'done' });
                            cleanup();
                            resolve();
                            break;

                        case 'error':
                            onChunk({ type: 'error', error: data.error?.message || 'Unknown error' });
                            cleanup();
                            reject(new Error(data.error?.message || 'Stream error'));
                            break;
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
