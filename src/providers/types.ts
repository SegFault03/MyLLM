// LLM Provider Types - Unified interface for all providers

export type ProviderId =
    | 'openai'
    | 'openrouter'
    | 'gemini'
    | 'anthropic'
    | 'nvidia-nim'
    | 'electronhub';

export interface Provider {
    id: ProviderId;
    name: string;
    description: string;
    baseUrl: string;
    docsUrl: string;
    iconName: string;
    supportsStreaming: boolean;
    isOpenAICompatible: boolean;
}

export interface Model {
    id: string;
    name: string;
    providerId: ProviderId;
    contextWindow?: number;
    maxOutputTokens?: number;
    supportsImages?: boolean;
    supportsStreaming?: boolean;
}

export interface Message {
    id: string;
    conversationId: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    createdAt: number;
    tokenCount?: number;
}

export interface Conversation {
    id: string;
    title: string;
    providerId: ProviderId;
    model: string;
    systemPrompt?: string;
    createdAt: number;
    updatedAt: number;
}

export interface ChatParams {
    model: string;
    messages: Array<{
        role: 'user' | 'assistant' | 'system';
        content: string;
    }>;
    stream?: boolean;
    maxTokens?: number;
    temperature?: number;
}

export interface ChatChunk {
    type: 'content' | 'error' | 'done';
    content?: string;
    error?: string;
    usage?: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
}

export interface ProviderConfig {
    apiKey: string;
    selectedModel?: string;
    customBaseUrl?: string;
}

// Provider interface that all adapters must implement
export interface LLMProviderAdapter {
    id: ProviderId;
    name: string;

    // Validate API key
    validateApiKey(apiKey: string): Promise<boolean>;

    // Get available models
    getModels(apiKey: string): Promise<Model[]>;

    // Send chat completion with streaming
    chat(
        apiKey: string,
        params: ChatParams,
        onChunk: (chunk: ChatChunk) => void,
        signal?: AbortSignal
    ): Promise<void>;
}
