// Chat Store - Manages active chat session and streaming
import { create } from 'zustand';
import { getProviderAdapter } from '../providers';
import type { ChatChunk } from '../providers/types';
import { useConversationsStore } from './conversations';
import { useProviderStore } from './providers';

interface ErrorDetails {
    message: string;
    statusCode?: number;
    provider?: string;
    model?: string;
    rawError?: string;
}

interface ChatState {
    // Streaming state
    isStreaming: boolean;
    streamingContent: string;
    error: string | null;
    errorDetails: ErrorDetails | null;
    lastUserMessage: string | null;

    // Abort controller for canceling requests
    abortController: AbortController | null;

    // Actions
    sendMessage: (content: string) => Promise<void>;
    retryLastMessage: () => Promise<void>;
    stopStreaming: () => void;
    clearError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
    isStreaming: false,
    streamingContent: '',
    error: null,
    errorDetails: null,
    lastUserMessage: null,
    abortController: null,

    sendMessage: async (content: string) => {
        const providerStore = useProviderStore.getState();
        const conversationsStore = useConversationsStore.getState();

        const { selectedProviderId, selectedModel } = providerStore;

        if (!selectedProviderId || !selectedModel) {
            set({
                error: 'Please select a provider and model',
                errorDetails: { message: 'No provider or model selected' }
            });
            return;
        }

        // Store the user message for potential retry
        set({ lastUserMessage: content });

        // Ensure we have a conversation
        let { currentConversation } = conversationsStore;
        if (!currentConversation) {
            currentConversation = await conversationsStore.createConversation(
                selectedProviderId,
                selectedModel
            );
        }

        // Add user message
        await conversationsStore.addMessage('user', content);

        // Get API key
        const apiKey = await providerStore.getApiKey(selectedProviderId);
        if (!apiKey) {
            set({
                error: 'API key not configured',
                errorDetails: {
                    message: 'API key not configured',
                    provider: selectedProviderId
                }
            });
            return;
        }

        // Prepare messages for API
        const messages = useConversationsStore.getState().messages.map(m => ({
            role: m.role,
            content: m.content,
        }));

        // Set up streaming
        const abortController = new AbortController();
        set({
            isStreaming: true,
            streamingContent: '',
            error: null,
            errorDetails: null,
            abortController,
        });

        try {
            const adapter = getProviderAdapter(selectedProviderId);

            await adapter.chat(
                apiKey,
                {
                    model: selectedModel,
                    messages,
                    stream: true,
                },
                (chunk: ChatChunk) => {
                    switch (chunk.type) {
                        case 'content':
                            set(state => ({
                                streamingContent: state.streamingContent + (chunk.content || ''),
                            }));
                            break;

                        case 'error':
                            set({
                                error: chunk.error || 'An error occurred',
                                errorDetails: {
                                    message: chunk.error || 'Unknown error',
                                    provider: selectedProviderId,
                                    model: selectedModel,
                                }
                            });
                            break;

                        case 'done':
                            // Final chunk, content will be saved below
                            break;
                    }
                },
                abortController.signal
            );

            // Save assistant message
            const finalContent = get().streamingContent;
            if (finalContent) {
                await conversationsStore.addMessage('assistant', finalContent);
            }

        } catch (error) {
            const err = error as Error & { status?: number };
            const errorMessage = err.message || '';

            if (errorMessage === 'Aborted') {
                // User cancelled, not an error
                return;
            }

            // Parse error for more details
            let statusCode: number | undefined;
            let displayError = 'Failed to get response';
            let rawError = errorMessage;

            // Try to extract status code from error message
            const statusMatch = errorMessage.match(/(\d{3})/);
            if (statusMatch) {
                statusCode = parseInt(statusMatch[1], 10);
            }
            if (err.status) {
                statusCode = err.status;
            }

            // Provide more helpful error messages based on status
            if (statusCode === 401 || statusCode === 403) {
                displayError = 'Authentication failed. Please check your API key.';
            } else if (statusCode === 429) {
                displayError = 'Rate limit exceeded. Please wait and try again.';
            } else if (statusCode === 400) {
                displayError = 'Invalid request. The model may not support this request.';
            } else if (statusCode === 404) {
                displayError = 'Model not found. Please select a different model.';
            } else if (statusCode === 500 || statusCode === 502 || statusCode === 503) {
                displayError = 'Server error. The provider may be experiencing issues.';
            } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
                displayError = 'Network error. Check your internet connection.';
            } else if (errorMessage.includes('Stream error')) {
                displayError = 'Streaming failed. Try again or check your API key.';
            } else if (errorMessage) {
                displayError = errorMessage.length > 100
                    ? errorMessage.substring(0, 100) + '...'
                    : errorMessage;
            }

            set({
                error: displayError,
                errorDetails: {
                    message: displayError,
                    statusCode,
                    provider: selectedProviderId,
                    model: selectedModel,
                    rawError: rawError.length > 500 ? rawError.substring(0, 500) + '...' : rawError,
                }
            });
        } finally {
            set({
                isStreaming: false,
                streamingContent: '',
                abortController: null,
            });
        }
    },

    retryLastMessage: async () => {
        const { lastUserMessage } = get();
        const conversationsStore = useConversationsStore.getState();
        const messages = conversationsStore.messages;

        if (!lastUserMessage || messages.length === 0) {
            return;
        }

        // Find the last user message in the conversation
        const lastUserIndex = [...messages].reverse().findIndex(m => m.role === 'user');
        if (lastUserIndex === -1) return;

        const actualIndex = messages.length - 1 - lastUserIndex;
        const lastUserMsg = messages[actualIndex];

        // Delete the last user message and any assistant messages after it
        await conversationsStore.deleteMessageAndAfter(lastUserMsg.id);

        // Clear error and resend
        set({ error: null, errorDetails: null });
        await get().sendMessage(lastUserMsg.content);
    },

    stopStreaming: () => {
        const { abortController, streamingContent } = get();

        if (abortController) {
            abortController.abort();
        }

        // Save partial response if any
        if (streamingContent) {
            useConversationsStore.getState().addMessage('assistant', streamingContent + ' [interrupted]');
        }

        set({
            isStreaming: false,
            streamingContent: '',
            abortController: null,
        });
    },

    clearError: () => {
        set({ error: null, errorDetails: null });
    },
}));
