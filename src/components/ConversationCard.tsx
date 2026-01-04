// Conversation Card Component - Premium List item for conversations
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getProvider } from '../providers/registry';
import type { Conversation } from '../providers/types';
import Theme from '../theme';

interface ConversationCardProps {
    conversation: Conversation;
    onPress: () => void;
    onDelete?: () => void;
    isActive?: boolean;
}

export function ConversationCard({
    conversation,
    onPress,
    onDelete,
    isActive = false,
}: ConversationCardProps) {
    const provider = getProvider(conversation.providerId);
    const providerColor = Theme.providers[conversation.providerId] || Theme.primary[500];

    const timeAgo = formatDistanceToNow(conversation.updatedAt, { addSuffix: true });

    return (
        <TouchableOpacity
            style={[styles.container, isActive && styles.activeContainer]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {/* Left accent border */}
            <View style={[styles.accentBorder, { backgroundColor: providerColor }]} />

            <View style={styles.content}>
                {/* Title */}
                <Text style={styles.title} numberOfLines={2}>
                    {conversation.title}
                </Text>

                {/* Meta row */}
                <View style={styles.metaRow}>
                    {/* Provider badge */}
                    <View style={[styles.providerBadge, { backgroundColor: providerColor + '20' }]}>
                        <Ionicons
                            name={provider.iconName as any}
                            size={12}
                            color={providerColor}
                        />
                        <Text style={[styles.providerName, { color: providerColor }]}>
                            {provider.name}
                        </Text>
                    </View>

                    {/* Model name */}
                    <Text style={styles.model} numberOfLines={1}>
                        {conversation.model.length > 18
                            ? conversation.model.substring(0, 18) + '...'
                            : conversation.model}
                    </Text>
                </View>

                {/* Time */}
                <Text style={styles.time}>{timeAgo}</Text>
            </View>

            {onDelete && (
                <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={onDelete}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <View style={styles.deleteButtonInner}>
                        <Ionicons
                            name="trash-outline"
                            size={16}
                            color={Theme.semantic.error}
                        />
                    </View>
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'stretch',
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.xl,
        marginHorizontal: Theme.spacing.lg,
        marginVertical: Theme.spacing.sm,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    activeContainer: {
        borderColor: Theme.primary[500],
        borderWidth: 2,
    },
    accentBorder: {
        width: 4,
    },
    content: {
        flex: 1,
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.lg,
    },
    title: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
        lineHeight: Theme.typography.fontSize.md * 1.4,
        marginBottom: Theme.spacing.sm,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: Theme.spacing.sm,
        marginBottom: Theme.spacing.xs,
    },
    providerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: Theme.spacing.xs,
        borderRadius: Theme.borderRadius.sm,
        gap: 4,
    },
    providerName: {
        fontSize: Theme.typography.fontSize.xs,
        fontWeight: '600',
    },
    model: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.xs,
    },
    messageCountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    messageCount: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.xs,
    },
    time: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.xs,
    },
    deleteButton: {
        justifyContent: 'center',
        paddingHorizontal: Theme.spacing.md,
    },
    deleteButtonInner: {
        padding: Theme.spacing.sm,
        backgroundColor: Theme.semantic.error + '15',
        borderRadius: Theme.borderRadius.md,
    },
});
