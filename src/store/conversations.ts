// Conversations Store - Manages conversation history
import { create } from 'zustand';
import type { Conversation, Message, ProviderId } from '../providers/types';
import * as Database from '../storage/database';

interface ConversationsState {
    conversations: Conversation[];
    currentConversation: Conversation | null;
    messages: Message[];
    isLoading: boolean;
    error: string | null;

    // Actions
    initialize: () => Promise<void>;
    loadConversations: () => Promise<void>;
    createConversation: (providerId: ProviderId, model: string) => Promise<Conversation>;
    selectConversation: (id: string) => Promise<void>;
    updateConversationTitle: (id: string, title: string) => Promise<void>;
    deleteConversation: (id: string) => Promise<void>;
    loadMessages: (conversationId: string) => Promise<void>;
    addMessage: (role: 'user' | 'assistant' | 'system', content: string) => Promise<Message>;
    updateMessage: (id: string, content: string) => Promise<void>;
    deleteMessage: (id: string) => Promise<void>;
    deleteMessageAndAfter: (id: string) => Promise<void>;
    clearCurrentConversation: () => void;
}

export const useConversationsStore = create<ConversationsState>((set, get) => ({
    conversations: [],
    currentConversation: null,
    messages: [],
    isLoading: false,
    error: null,

    initialize: async () => {
        set({ isLoading: true });
        try {
            await Database.initDatabase();
            await get().loadConversations();
            set({ isLoading: false });
        } catch (error) {
            set({ isLoading: false, error: 'Failed to initialize database' });
        }
    },

    loadConversations: async () => {
        try {
            const conversations = await Database.getAllConversations();
            set({ conversations });
        } catch (error) {
            set({ error: 'Failed to load conversations' });
        }
    },

    createConversation: async (providerId: ProviderId, model: string) => {
        const conversation = await Database.createConversation(providerId, model);
        set({
            conversations: [conversation, ...get().conversations],
            currentConversation: conversation,
            messages: [],
        });
        return conversation;
    },

    selectConversation: async (id: string) => {
        set({ isLoading: true });

        try {
            const conversation = await Database.getConversation(id);
            if (conversation) {
                set({ currentConversation: conversation });
                await get().loadMessages(id);
            }
            set({ isLoading: false });
        } catch (error) {
            set({ isLoading: false, error: 'Failed to load conversation' });
        }
    },

    updateConversationTitle: async (id: string, title: string) => {
        await Database.updateConversation(id, { title });

        set({
            conversations: get().conversations.map(c =>
                c.id === id ? { ...c, title } : c
            ),
            currentConversation: get().currentConversation?.id === id
                ? { ...get().currentConversation!, title }
                : get().currentConversation,
        });
    },

    deleteConversation: async (id: string) => {
        await Database.deleteConversation(id);

        const conversations = get().conversations.filter(c => c.id !== id);
        const currentConversation = get().currentConversation?.id === id
            ? null
            : get().currentConversation;

        set({
            conversations,
            currentConversation,
            messages: currentConversation ? get().messages : [],
        });
    },

    loadMessages: async (conversationId: string) => {
        try {
            const messages = await Database.getMessages(conversationId);
            set({ messages });
        } catch (error) {
            set({ error: 'Failed to load messages' });
        }
    },

    addMessage: async (role: 'user' | 'assistant' | 'system', content: string) => {
        const { currentConversation } = get();
        if (!currentConversation) {
            throw new Error('No conversation selected');
        }

        const message = await Database.addMessage(
            currentConversation.id,
            role,
            content
        );

        set({ messages: [...get().messages, message] });

        // Auto-generate title from first user message
        if (role === 'user' && get().messages.length === 1) {
            const title = content.slice(0, 50) + (content.length > 50 ? '...' : '');
            await get().updateConversationTitle(currentConversation.id, title);
        }

        return message;
    },

    updateMessage: async (id: string, content: string) => {
        await Database.updateMessage(id, content);

        set({
            messages: get().messages.map(m =>
                m.id === id ? { ...m, content } : m
            ),
        });
    },

    deleteMessage: async (id: string) => {
        const { currentConversation, messages } = get();
        if (!currentConversation) return;

        await Database.deleteMessage(id);
        set({
            messages: messages.filter(m => m.id !== id),
        });
    },

    deleteMessageAndAfter: async (id: string) => {
        const { currentConversation, messages } = get();
        if (!currentConversation) return;

        const index = messages.findIndex(m => m.id === id);
        if (index === -1) return;

        await Database.deleteMessagesFromId(currentConversation.id, id);
        set({
            messages: messages.slice(0, index),
        });
    },

    clearCurrentConversation: () => {
        set({ currentConversation: null, messages: [] });
    },
}));
