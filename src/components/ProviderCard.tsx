// Provider Card Component - Premium design for selecting and configuring providers
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Provider } from '../providers/types';
import Theme from '../theme';

interface ProviderCardProps {
    provider: Provider;
    isConfigured: boolean;
    isSelected: boolean;
    onPress: () => void;
}

export function ProviderCard({
    provider,
    isConfigured,
    isSelected,
    onPress,
}: ProviderCardProps) {
    const providerColor = Theme.providers[provider.id] || Theme.primary[500];

    return (
        <TouchableOpacity
            style={[
                styles.container,
                isSelected && styles.selectedContainer,
                isSelected && { borderColor: providerColor },
            ]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {/* Provider icon */}
            <View style={[styles.iconContainer, { backgroundColor: providerColor }]}>
                <Ionicons
                    name={provider.iconName as any}
                    size={24}
                    color="#FFFFFF"
                />
            </View>

            <View style={styles.content}>
                <View style={styles.nameRow}>
                    <Text style={styles.name}>{provider.name}</Text>
                    {isSelected && (
                        <View style={[styles.activeBadge, { backgroundColor: providerColor + '20' }]}>
                            <Text style={[styles.activeBadgeText, { color: providerColor }]}>Active</Text>
                        </View>
                    )}
                </View>
                <Text style={styles.description} numberOfLines={1}>
                    {provider.description}
                </Text>
            </View>

            <View style={styles.status}>
                {isConfigured ? (
                    <View style={styles.configuredBadge}>
                        <Ionicons name="checkmark-circle" size={20} color={Theme.semantic.success} />
                    </View>
                ) : (
                    <View style={styles.setupBadge}>
                        <Text style={styles.setupText}>Setup</Text>
                    </View>
                )}
                <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={Theme.colors.textTertiary}
                />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceElevated,
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.xl,
        marginHorizontal: Theme.spacing.lg,
        marginVertical: Theme.spacing.sm,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    selectedContainer: {
        backgroundColor: Theme.colors.surface,
        borderWidth: 2,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: Theme.borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Theme.spacing.lg,
    },
    content: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
    },
    name: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.lg,
        fontWeight: '600',
    },
    activeBadge: {
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: 2,
        borderRadius: Theme.borderRadius.sm,
    },
    activeBadgeText: {
        fontSize: Theme.typography.fontSize.xs,
        fontWeight: '600',
    },
    description: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: Theme.spacing.xs,
    },
    status: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
    },
    configuredBadge: {
        // Just the icon
    },
    setupBadge: {
        backgroundColor: Theme.primary[500] + '20',
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: Theme.spacing.xs,
        borderRadius: Theme.borderRadius.sm,
    },
    setupText: {
        color: Theme.primary[500],
        fontSize: Theme.typography.fontSize.xs,
        fontWeight: '600',
    },
});
