// Google Gemini Provider Adapter
import EventSource from 'react-native-sse';
import type { ChatChunk, ChatParams, LLMProviderAdapter, Model } from './types';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

const DEFAULT_MODELS: Model[] = [
    { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash', providerId: 'gemini', contextWindow: 1048576 },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', providerId: 'gemini', contextWindow: 2097152 },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', providerId: 'gemini', contextWindow: 1048576 },
    { id: 'gemini-1.5-flash-8b', name: 'Gemini 1.5 Flash 8B', providerId: 'gemini', contextWindow: 1048576 },
];

// Convert OpenAI-style messages to Gemini format
function convertToGeminiFormat(messages: ChatParams['messages']) {
    const contents: { role: string; parts: { text: string }[] }[] = [];
    let systemInstruction: { parts: { text: string }[] } | undefined;

    for (const msg of messages) {
        if (msg.role === 'system') {
            systemInstruction = { parts: [{ text: msg.content }] };
        } else {
            contents.push({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }],
            });
        }
    }

    return { contents, systemInstruction };
}

export const geminiProvider: LLMProviderAdapter = {
    id: 'gemini',
    name: 'Google AI Studio',

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            const response = await fetch(
                `${BASE_URL}/models?key=${apiKey}`
            );
            return response.ok;
        } catch {
            return false;
        }
    },

    async getModels(apiKey: string): Promise<Model[]> {
        try {
            const response = await fetch(
                `${BASE_URL}/models?key=${apiKey}`
            );

            if (!response.ok) {
                return DEFAULT_MODELS;
            }

            const data = await response.json();
            const models: Model[] = data.models
                .filter((m: { name: string; supportedGenerationMethods?: string[] }) =>
                    m.supportedGenerationMethods?.includes('generateContent'))
                .map((m: { name: string; displayName?: string; inputTokenLimit?: number }) => ({
                    id: m.name.replace('models/', ''),
                    name: m.displayName || m.name,
                    providerId: 'gemini' as const,
                    contextWindow: m.inputTokenLimit,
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
        const { contents, systemInstruction } = convertToGeminiFormat(params.messages);

        return new Promise((resolve, reject) => {
            const url = `${BASE_URL}/models/${params.model}:streamGenerateContent?key=${apiKey}&alt=sse`;

            const es = new EventSource(url, {
                headers: {
                    'Content-Type': 'application/json',
                },
                method: 'POST',
                body: JSON.stringify({
                    contents,
                    systemInstruction,
                    generationConfig: {
                        maxOutputTokens: params.maxTokens,
                        temperature: params.temperature,
                    },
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

                    // Extract text from candidates
                    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (text) {
                        onChunk({ type: 'content', content: text });
                    }

                    // Check for finish reason
                    if (data.candidates?.[0]?.finishReason) {
                        const usage = data.usageMetadata;
                        onChunk({
                            type: 'done',
                            usage: usage ? {
                                promptTokens: usage.promptTokenCount || 0,
                                completionTokens: usage.candidatesTokenCount || 0,
                                totalTokens: usage.totalTokenCount || 0,
                            } : undefined,
                        });
                        cleanup();
                        resolve();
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
