// Chat Screen - Redesigned Conversation View
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    FlatList,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

import { ChatInput, MessageBubble, StreamingIndicator } from '../../src/components';
import { getProvider } from '../../src/providers/registry';
import type { Message } from '../../src/providers/types';
import { useChatStore, useConversationsStore, useProviderStore } from '../../src/store';
import Theme from '../../src/theme';

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : Constants.statusBarHeight;

export default function ChatScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const navigation = useNavigation();
    const router = useRouter();
    const flatListRef = useRef<FlatList>(null);
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    const {
        currentConversation,
        messages,
        selectConversation,
        deleteMessage,
        deleteMessageAndAfter,
    } = useConversationsStore();

    const {
        isStreaming,
        streamingContent,
        error,
        errorDetails,
        sendMessage,
        stopStreaming,
        clearError,
        retryLastMessage,
    } = useChatStore();

    const { selectedProviderId, selectedModel } = useProviderStore();

    // Get provider info for display
    const provider = currentConversation
        ? getProvider(currentConversation.providerId)
        : selectedProviderId
            ? getProvider(selectedProviderId)
            : null;

    const modelName = currentConversation?.model || selectedModel || 'No model';
    const providerColor = provider
        ? Theme.providers[provider.id as keyof typeof Theme.providers]
        : Theme.primary[500];

    // Keyboard handling for Android
    useEffect(() => {
        const showSubscription = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            (e) => {
                setKeyboardHeight(e.endCoordinates.height);
                setTimeout(() => {
                    flatListRef.current?.scrollToEnd({ animated: true });
                }, 50);
            }
        );
        const hideSubscription = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
            () => {
                setKeyboardHeight(0);
            }
        );

        return () => {
            showSubscription.remove();
            hideSubscription.remove();
        };
    }, []);

    // Load conversation on mount
    useEffect(() => {
        if (id) {
            selectConversation(id);
        }
    }, [id, selectConversation]);

    // Hide default header
    useEffect(() => {
        navigation.setOptions({
            headerShown: false,
        });
    }, [navigation]);

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        if (messages.length > 0 || isStreaming) {
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
        }
    }, [messages.length, isStreaming, streamingContent]);

    const handleSend = async (content: string) => {
        clearError();
        await sendMessage(content);
    };

    const handleBack = () => {
        router.back();
    };

    // Create a virtual message for streaming content
    const displayMessages: (Message | { id: string; role: 'assistant'; content: string; isStreaming: true })[] = [
        ...messages,
        ...(isStreaming && streamingContent ? [{
            id: 'streaming',
            role: 'assistant' as const,
            content: streamingContent,
            isStreaming: true as const,
            conversationId: id || '',
            createdAt: Date.now(),
        }] : []),
    ];

    // Find the last assistant message for retry functionality
    const lastAssistantIndex = [...displayMessages].reverse().findIndex(m => m.role === 'assistant' && !('isStreaming' in m && m.isStreaming));
    const lastAssistantId = lastAssistantIndex !== -1 ? displayMessages[displayMessages.length - 1 - lastAssistantIndex]?.id : null;

    const renderMessage = ({ item }: { item: typeof displayMessages[0] }) => (
        <MessageBubble
            message={item as Message}
            isStreaming={'isStreaming' in item && item.isStreaming}
            modelName={modelName}
            onDelete={deleteMessage}
            onDeleteAndAfter={deleteMessageAndAfter}
            onRetry={retryLastMessage}
            isLastAssistantMessage={item.id === lastAssistantId}
        />
    );

    // Format model name for display - shorter for header
    const displayModelName = modelName.split('/').pop() || modelName;
    const shortModelName = displayModelName.length > 25
        ? displayModelName.substring(0, 25) + '...'
        : displayModelName;

    const content = (
        <>
            {/* Custom Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleBack}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="chevron-back" size={28} color={Theme.colors.textPrimary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.headerCenter}
                    onPress={() => router.push('/(tabs)/settings')}
                    activeOpacity={0.7}
                >
                    <View style={styles.headerTitleRow}>
                        <View style={[styles.providerDot, { backgroundColor: providerColor }]} />
                        <Text style={styles.headerTitle} numberOfLines={1}>
                            {provider?.name || 'Chat'}
                        </Text>
                        <Ionicons name="chevron-down" size={14} color={Theme.colors.textSecondary} />
                    </View>
                    <Text style={styles.headerSubtitle} numberOfLines={1}>
                        {shortModelName}
                    </Text>
                </TouchableOpacity>

                <View style={styles.headerSpacer} />
            </View>

            <View style={styles.chatContainer}>
                <FlatList
                    ref={flatListRef}
                    data={displayMessages}
                    keyExtractor={(item) => item.id}
                    renderItem={renderMessage}
                    contentContainerStyle={[
                        styles.messageList,
                        displayMessages.length === 0 && styles.emptyList,
                    ]}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <View style={[styles.emptyIcon, { backgroundColor: providerColor + '20' }]}>
                                <Ionicons
                                    name={provider?.iconName as any || 'chatbubble'}
                                    size={40}
                                    color={providerColor}
                                />
                            </View>
                            <Text style={styles.emptyTitle}>Start a conversation</Text>
                            <Text style={styles.emptySubtitle}>
                                Using {provider?.name || 'AI'}
                            </Text>
                            <Text style={styles.emptyModel}>
                                {shortModelName}
                            </Text>
                        </View>
                    }
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="interactive"
                    automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
                />

                <StreamingIndicator isVisible={isStreaming && !streamingContent} />

                {error && (
                    <View style={styles.errorContainer}>
                        <View style={styles.errorContent}>
                            <Ionicons name="alert-circle" size={18} color={Theme.semantic.error} />
                            <Text style={styles.errorText} numberOfLines={2}>{error}</Text>
                        </View>
                        <View style={styles.errorActions}>
                            <TouchableOpacity style={styles.retryButton} onPress={retryLastMessage}>
                                <Ionicons name="refresh" size={16} color={Theme.primary[500]} />
                                <Text style={styles.retryText}>Retry</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.dismissButton} onPress={clearError}>
                                <Ionicons name="close" size={18} color={Theme.colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                <ChatInput
                    onSend={handleSend}
                    onStop={stopStreaming}
                    isStreaming={isStreaming}
                    placeholder={`Message ${provider?.name || 'AI'}...`}
                />
            </View>
        </>
    );

    // iOS uses KeyboardAvoidingView, Android handles via padding
    if (Platform.OS === 'ios') {
        return (
            <View style={styles.safeArea}>
                <KeyboardAvoidingView
                    style={styles.container}
                    behavior="padding"
                    keyboardVerticalOffset={0}
                >
                    {content}
                </KeyboardAvoidingView>
            </View>
        );
    }

    return (
        <View style={styles.safeArea}>
            <StatusBar barStyle="light-content" backgroundColor={Theme.colors.surface} />
            <View style={[styles.container, { paddingBottom: keyboardHeight > 0 ? keyboardHeight - 20 : 0 }]}>
                {content}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Theme.colors.background,
    },
    container: {
        flex: 1,
    },
    chatContainer: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Theme.spacing.sm,
        paddingTop: STATUSBAR_HEIGHT + Theme.spacing.sm,
        paddingBottom: Theme.spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Theme.colors.border,
        backgroundColor: Theme.colors.surface,
        minHeight: 56 + STATUSBAR_HEIGHT,
    },
    backButton: {
        padding: Theme.spacing.sm,
    },
    headerCenter: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: Theme.spacing.sm,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.xs,
    },
    providerDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    headerTitle: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    headerSubtitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.xs,
        marginTop: 2,
        maxWidth: 200,
    },
    headerSpacer: {
        width: 44, // Same as back button for centering
    },
    messageList: {
        flexGrow: 1,
        paddingTop: Theme.spacing.md,
        paddingBottom: Theme.spacing.sm,
    },
    emptyList: {
        justifyContent: 'center',
    },
    emptyState: {
        alignItems: 'center',
        paddingHorizontal: Theme.spacing.xxl,
        paddingVertical: Theme.spacing.xxxl,
    },
    emptyIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Theme.spacing.lg,
    },
    emptyTitle: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.xl,
        fontWeight: '600',
    },
    emptySubtitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.md,
        textAlign: 'center',
        marginTop: Theme.spacing.sm,
    },
    emptyModel: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: Theme.spacing.xs,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Theme.semantic.error + '15',
        paddingHorizontal: Theme.spacing.md,
        paddingVertical: Theme.spacing.sm,
        marginHorizontal: Theme.spacing.lg,
        marginBottom: Theme.spacing.sm,
        borderRadius: Theme.borderRadius.md,
        borderWidth: 1,
        borderColor: Theme.semantic.error + '30',
    },
    errorContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
    },
    errorText: {
        flex: 1,
        color: Theme.semantic.error,
        fontSize: Theme.typography.fontSize.sm,
    },
    errorActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.xs,
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.xs,
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: Theme.spacing.xs,
        backgroundColor: Theme.primary[500] + '20',
        borderRadius: Theme.borderRadius.sm,
    },
    retryText: {
        color: Theme.primary[500],
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
    },
    dismissButton: {
        padding: Theme.spacing.xs,
    },
});
