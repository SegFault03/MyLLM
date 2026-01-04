// Update Banner Component - Shows when an update is available
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Theme from '../theme';

interface UpdateBannerProps {
    currentVersion: string;
    newVersion: string;
    isDownloading?: boolean;
    onUpdate: () => void;
    onDismiss: () => void;
    onSkip: () => void;
}

export function UpdateBanner({
    currentVersion,
    newVersion,
    isDownloading = false,
    onUpdate,
    onDismiss,
    onSkip,
}: UpdateBannerProps) {
    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Ionicons name="arrow-up-circle" size={24} color={Theme.primary[500]} />
                </View>
                <View style={styles.textContainer}>
                    <Text style={styles.title}>Update Available</Text>
                    <Text style={styles.subtitle}>
                        v{currentVersion} → v{newVersion}
                    </Text>
                </View>
            </View>

            <View style={styles.actions}>
                {isDownloading ? (
                    <View style={styles.downloadingContainer}>
                        <ActivityIndicator size="small" color={Theme.primary[500]} />
                        <Text style={styles.downloadingText}>Downloading...</Text>
                    </View>
                ) : (
                    <>
                        <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
                            <Text style={styles.skipText}>Skip</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.updateButton} onPress={onUpdate}>
                            <Ionicons name="download-outline" size={16} color="#fff" />
                            <Text style={styles.updateText}>Update</Text>
                        </TouchableOpacity>
                    </>
                )}
                <TouchableOpacity style={styles.dismissButton} onPress={onDismiss}>
                    <Ionicons name="close" size={20} color={Theme.colors.textSecondary} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.lg,
        marginHorizontal: Theme.spacing.lg,
        marginTop: Theme.spacing.md,
        padding: Theme.spacing.md,
        borderWidth: 1,
        borderColor: Theme.primary[500] + '30',
        shadowColor: Theme.primary[500],
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Theme.spacing.md,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Theme.primary[500] + '20',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Theme.spacing.md,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    subtitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: 2,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
    },
    skipButton: {
        paddingHorizontal: Theme.spacing.md,
        paddingVertical: Theme.spacing.sm,
    },
    skipText: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '500',
    },
    updateButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Theme.spacing.xs,
        backgroundColor: Theme.primary[500],
        paddingVertical: Theme.spacing.sm,
        paddingHorizontal: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
    },
    updateText: {
        color: '#fff',
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
    },
    dismissButton: {
        padding: Theme.spacing.xs,
    },
    downloadingContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Theme.spacing.sm,
    },
    downloadingText: {
        color: Theme.primary[500],
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '500',
    },
});
