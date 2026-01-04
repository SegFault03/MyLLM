// Message Bubble Component - Premium chat messages with markdown and actions
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import type { Message } from '../providers/types';
import Theme from '../theme';

interface MessageBubbleProps {
    message: Message;
    isStreaming?: boolean;
    modelName?: string;
    onDelete?: (messageId: string) => void;
    onDeleteAndAfter?: (messageId: string) => void;
    onRetry?: () => void;
    isLastAssistantMessage?: boolean;
}

export function MessageBubble({
    message,
    isStreaming,
    modelName,
    onDelete,
    onDeleteAndAfter,
    onRetry,
    isLastAssistantMessage,
}: MessageBubbleProps) {
    const [showActions, setShowActions] = useState(false);
    const isUser = message.role === 'user';
    const isSystem = message.role === 'system';

    // Extract short model name (e.g., "gpt-4o" from "openai/gpt-4o")
    const shortModelName = modelName
        ? (modelName.includes('/') ? modelName.split('/').pop() : modelName)
        : 'AI';

    const handleLongPress = async () => {
        if (isStreaming) return;
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setShowActions(true);
    };

    const handleCopy = async () => {
        await Clipboard.setStringAsync(message.content);
        setShowActions(false);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    const handleDelete = () => {
        setShowActions(false);
        Alert.alert(
            'Delete Message',
            'Are you sure you want to delete this message?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => onDelete?.(message.id)
                },
            ]
        );
    };

    const handleDeleteAndAfter = () => {
        setShowActions(false);
        Alert.alert(
            'Delete Messages',
            'Delete this message and all messages after it?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete All',
                    style: 'destructive',
                    onPress: () => onDeleteAndAfter?.(message.id)
                },
            ]
        );
    };

    const handleRetry = () => {
        setShowActions(false);
        onRetry?.();
    };

    return (
        <>
            <Pressable
                onLongPress={handleLongPress}
                delayLongPress={400}
                style={[
                    styles.container,
                    isUser ? styles.userContainer : styles.assistantContainer,
                    isSystem && styles.systemContainer,
                ]}
            >
                {/* Role indicator for assistant */}
                {!isUser && !isSystem && (
                    <View style={styles.roleIndicator}>
                        <View style={styles.roleDot} />
                        <Text style={styles.roleText} numberOfLines={1}>
                            {shortModelName}
                        </Text>
                    </View>
                )}

                <View style={[
                    styles.bubble,
                    isUser ? styles.userBubble : styles.assistantBubble,
                    isSystem && styles.systemBubble,
                    isStreaming && styles.streamingBubble,
                ]}>
                    <Markdown style={isUser ? userMarkdownStyles : markdownStyles}>
                        {message.content + (isStreaming ? '▊' : '')}
                    </Markdown>
                </View>
            </Pressable>

            {/* Action Menu Modal */}
            <Modal
                visible={showActions}
                transparent
                animationType="fade"
                onRequestClose={() => setShowActions(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowActions(false)}
                >
                    <View style={styles.actionMenu}>
                        <Text style={styles.actionMenuTitle}>
                            {isUser ? 'Your Message' : 'AI Response'}
                        </Text>

                        <TouchableOpacity style={styles.actionItem} onPress={handleCopy}>
                            <Ionicons name="copy-outline" size={20} color={Theme.colors.textPrimary} />
                            <Text style={styles.actionText}>Copy</Text>
                        </TouchableOpacity>

                        {isLastAssistantMessage && onRetry && (
                            <TouchableOpacity style={styles.actionItem} onPress={handleRetry}>
                                <Ionicons name="refresh-outline" size={20} color={Theme.primary[500]} />
                                <Text style={[styles.actionText, { color: Theme.primary[500] }]}>Retry</Text>
                            </TouchableOpacity>
                        )}

                        {onDelete && (
                            <TouchableOpacity style={styles.actionItem} onPress={handleDelete}>
                                <Ionicons name="trash-outline" size={20} color={Theme.semantic.error} />
                                <Text style={[styles.actionText, { color: Theme.semantic.error }]}>Delete</Text>
                            </TouchableOpacity>
                        )}

                        {onDeleteAndAfter && (
                            <TouchableOpacity style={styles.actionItem} onPress={handleDeleteAndAfter}>
                                <Ionicons name="trash-bin-outline" size={20} color={Theme.semantic.error} />
                                <Text style={[styles.actionText, { color: Theme.semantic.error }]}>Delete & All After</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </Pressable>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.sm,
    },
    userContainer: {
        alignItems: 'flex-end',
    },
    assistantContainer: {
        alignItems: 'flex-start',
    },
    systemContainer: {
        alignItems: 'center',
    },
    roleIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Theme.spacing.xs,
        gap: Theme.spacing.xs,
        maxWidth: 200,
    },
    roleDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Theme.accent.teal,
    },
    roleText: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.xs,
        fontWeight: '600',
    },
    bubble: {
        maxWidth: '88%',
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.md,
        borderRadius: Theme.borderRadius.xl,
    },
    userBubble: {
        backgroundColor: Theme.primary[500],
        borderBottomRightRadius: Theme.borderRadius.sm,
    },
    assistantBubble: {
        backgroundColor: Theme.colors.surfaceElevated,
        borderBottomLeftRadius: Theme.borderRadius.sm,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    systemBubble: {
        backgroundColor: Theme.colors.surfaceOverlay,
        maxWidth: '95%',
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    streamingBubble: {
        borderColor: Theme.accent.teal,
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionMenu: {
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.xl,
        padding: Theme.spacing.lg,
        minWidth: 220,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    actionMenuTitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
        marginBottom: Theme.spacing.md,
        textAlign: 'center',
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.md,
        paddingVertical: Theme.spacing.md,
        paddingHorizontal: Theme.spacing.sm,
    },
    actionText: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '500',
    },
});

// Markdown styles for assistant messages
const markdownStyles = {
    body: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
    },
    paragraph: {
        marginTop: 0,
        marginBottom: 4,
        color: Theme.colors.textPrimary,
    },
    text: {
        color: Theme.colors.textPrimary,
    },
    code_inline: {
        backgroundColor: Theme.colors.surfaceOverlay,
        color: Theme.accent.teal,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        fontFamily: Theme.typography.fontFamily.mono,
        fontSize: Theme.typography.fontSize.sm,
    },
    code_block: {
        backgroundColor: Theme.colors.surface,
        padding: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        fontFamily: Theme.typography.fontFamily.mono,
        fontSize: Theme.typography.fontSize.sm,
        marginVertical: Theme.spacing.sm,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    fence: {
        backgroundColor: Theme.colors.surface,
        padding: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        fontFamily: Theme.typography.fontFamily.mono,
        fontSize: Theme.typography.fontSize.sm,
        color: Theme.colors.textPrimary,
        marginVertical: Theme.spacing.sm,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    link: {
        color: Theme.primary[400],
        textDecorationLine: 'underline' as const,
    },
    heading1: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.xxl,
        fontWeight: 'bold' as const,
        marginTop: Theme.spacing.lg,
        marginBottom: Theme.spacing.md,
    },
    heading2: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.xl,
        fontWeight: 'bold' as const,
        marginTop: Theme.spacing.lg,
        marginBottom: Theme.spacing.sm,
    },
    heading3: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.lg,
        fontWeight: '600' as const,
        marginTop: Theme.spacing.md,
        marginBottom: Theme.spacing.sm,
    },
    list_item: {
        color: Theme.colors.textPrimary,
        marginBottom: Theme.spacing.xs,
    },
    bullet_list: {
        marginBottom: Theme.spacing.sm,
    },
    ordered_list: {
        marginBottom: Theme.spacing.sm,
    },
    strong: {
        fontWeight: 'bold' as const,
        color: Theme.colors.textPrimary,
    },
    em: {
        fontStyle: 'italic' as const,
    },
    blockquote: {
        backgroundColor: Theme.colors.surfaceOverlay,
        borderLeftWidth: 3,
        borderLeftColor: Theme.primary[500],
        paddingLeft: Theme.spacing.md,
        paddingVertical: Theme.spacing.sm,
        marginVertical: Theme.spacing.sm,
        borderRadius: Theme.borderRadius.sm,
    },
};

// Markdown styles for user messages (lighter text on primary bg)
const userMarkdownStyles = {
    body: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.md,
    },
    paragraph: {
        marginTop: 0,
        marginBottom: 4,
        color: '#FFFFFF',
    },
    text: {
        color: '#FFFFFF',
    },
    code_inline: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        color: '#FFFFFF',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        fontFamily: Theme.typography.fontFamily.mono,
        fontSize: Theme.typography.fontSize.sm,
    },
    code_block: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        fontFamily: Theme.typography.fontFamily.mono,
        fontSize: Theme.typography.fontSize.sm,
        color: '#FFFFFF',
    },
    strong: {
        fontWeight: 'bold' as const,
        color: '#FFFFFF',
    },
    link: {
        color: '#FFFFFF',
        textDecorationLine: 'underline' as const,
    },
    list_item: {
        color: '#FFFFFF',
    },
    heading1: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.xxl,
        fontWeight: 'bold' as const,
    },
    heading2: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.xl,
        fontWeight: 'bold' as const,
    },
    heading3: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.lg,
        fontWeight: '600' as const,
    },
};
