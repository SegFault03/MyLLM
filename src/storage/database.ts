// AsyncStorage-based Database for Conversations and Messages
// Using AsyncStorage instead of SQLite for Expo Go compatibility
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import type { Conversation, Message, ProviderId } from '../providers/types';

const CONVERSATIONS_KEY = 'myllm_conversations';
const MESSAGES_PREFIX = 'myllm_messages_';

// Helper to get all conversations
async function getConversationsData(): Promise<Conversation[]> {
    try {
        const data = await AsyncStorage.getItem(CONVERSATIONS_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

// Helper to save all conversations
async function saveConversationsData(conversations: Conversation[]): Promise<void> {
    await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
}

// Helper to get messages for a conversation
async function getMessagesData(conversationId: string): Promise<Message[]> {
    try {
        const data = await AsyncStorage.getItem(`${MESSAGES_PREFIX}${conversationId}`);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

// Helper to save messages for a conversation
async function saveMessagesData(conversationId: string, messages: Message[]): Promise<void> {
    await AsyncStorage.setItem(`${MESSAGES_PREFIX}${conversationId}`, JSON.stringify(messages));
}

// Initialize (no-op for AsyncStorage)
export async function initDatabase(): Promise<void> {
    // No initialization needed for AsyncStorage
}

// Conversation CRUD operations
export async function createConversation(
    providerId: ProviderId,
    model: string,
    title?: string,
    systemPrompt?: string
): Promise<Conversation> {
    const now = Date.now();
    const conversation: Conversation = {
        id: randomUUID(),
        title: title || 'New Chat',
        providerId,
        model,
        systemPrompt,
        createdAt: now,
        updatedAt: now,
    };

    const conversations = await getConversationsData();
    conversations.unshift(conversation);
    await saveConversationsData(conversations);

    return conversation;
}

export async function getConversation(id: string): Promise<Conversation | null> {
    const conversations = await getConversationsData();
    return conversations.find(c => c.id === id) || null;
}

export async function getAllConversations(): Promise<Conversation[]> {
    const conversations = await getConversationsData();
    return conversations.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function updateConversation(
    id: string,
    updates: Partial<Pick<Conversation, 'title' | 'model' | 'systemPrompt'>>
): Promise<void> {
    const conversations = await getConversationsData();
    const index = conversations.findIndex(c => c.id === id);

    if (index !== -1) {
        conversations[index] = {
            ...conversations[index],
            ...updates,
            updatedAt: Date.now(),
        };
        await saveConversationsData(conversations);
    }
}

export async function deleteConversation(id: string): Promise<void> {
    const conversations = await getConversationsData();
    const filtered = conversations.filter(c => c.id !== id);
    await saveConversationsData(filtered);

    // Also delete associated messages
    await AsyncStorage.removeItem(`${MESSAGES_PREFIX}${id}`);
}

// Message CRUD operations
export async function addMessage(
    conversationId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    tokenCount?: number
): Promise<Message> {
    const message: Message = {
        id: randomUUID(),
        conversationId,
        role,
        content,
        createdAt: Date.now(),
        tokenCount,
    };

    const messages = await getMessagesData(conversationId);
    messages.push(message);
    await saveMessagesData(conversationId, messages);

    // Update conversation's updated_at timestamp
    await updateConversation(conversationId, {});

    return message;
}

export async function getMessages(conversationId: string): Promise<Message[]> {
    const messages = await getMessagesData(conversationId);
    return messages.sort((a, b) => a.createdAt - b.createdAt);
}

export async function updateMessage(id: string, content: string): Promise<void> {
    // Find which conversation this message belongs to
    const conversations = await getConversationsData();

    for (const conv of conversations) {
        const messages = await getMessagesData(conv.id);
        const index = messages.findIndex(m => m.id === id);

        if (index !== -1) {
            messages[index] = { ...messages[index], content };
            await saveMessagesData(conv.id, messages);
            return;
        }
    }
}

export async function deleteMessage(id: string): Promise<void> {
    const conversations = await getConversationsData();

    for (const conv of conversations) {
        const messages = await getMessagesData(conv.id);
        const filtered = messages.filter(m => m.id !== id);

        if (filtered.length !== messages.length) {
            await saveMessagesData(conv.id, filtered);
            return;
        }
    }
}

export async function getLastMessage(conversationId: string): Promise<Message | null> {
    const messages = await getMessagesData(conversationId);
    return messages.length > 0 ? messages[messages.length - 1] : null;
}

// Delete a message and all messages after it (for retry/cascade delete)
export async function deleteMessagesFromId(conversationId: string, messageId: string): Promise<void> {
    const messages = await getMessagesData(conversationId);
    const index = messages.findIndex(m => m.id === messageId);

    if (index !== -1) {
        const filtered = messages.slice(0, index);
        await saveMessagesData(conversationId, filtered);
        await updateConversation(conversationId, {});
    }
}

// Delete all messages from a specific index onwards
export async function deleteMessagesFromIndex(conversationId: string, startIndex: number): Promise<void> {
    const messages = await getMessagesData(conversationId);

    if (startIndex >= 0 && startIndex < messages.length) {
        const filtered = messages.slice(0, startIndex);
        await saveMessagesData(conversationId, filtered);
        await updateConversation(conversationId, {});
    }
}
