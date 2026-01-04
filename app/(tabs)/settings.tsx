// Settings Screen - Premium Provider Configuration
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

import { ProviderCard } from '../../src/components';
import { getAllProviders, getProvider } from '../../src/providers/registry';
import * as UpdateService from '../../src/services/updateService';
import { useProviderStore } from '../../src/store';
import Theme from '../../src/theme';

export default function SettingsScreen() {
    const router = useRouter();
    const providers = getAllProviders();

    const {
        hasApiKey,
        selectedProviderId,
        selectedModel,
    } = useProviderStore();

    const handleProviderPress = (providerId: string) => {
        router.push(`/settings/provider/${providerId}`);
    };

    const currentProvider = selectedProviderId ? getProvider(selectedProviderId) : null;
    const providerColor = selectedProviderId
        ? Theme.providers[selectedProviderId as keyof typeof Theme.providers]
        : Theme.primary[500];

    const configuredCount = Object.values(hasApiKey).filter(Boolean).length;

    // Update check state
    const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
    const [updateStatus, setUpdateStatus] = useState<UpdateService.UpdateStatus | null>(null);
    const currentVersion = UpdateService.getCurrentVersion();

    const handleCheckUpdate = useCallback(async () => {
        setIsCheckingUpdate(true);
        try {
            const status = await UpdateService.checkForUpdate(true);
            setUpdateStatus(status);
        } finally {
            setIsCheckingUpdate(false);
        }
    }, []);

    const handleDownloadUpdate = useCallback(() => {
        if (updateStatus?.releaseInfo?.downloadUrl) {
            UpdateService.downloadUpdate(updateStatus.releaseInfo.downloadUrl);
        } else if (updateStatus?.releaseInfo?.htmlUrl) {
            UpdateService.openReleasePage(updateStatus.releaseInfo.htmlUrl);
        }
    }, [updateStatus]);

    const handleSkipVersion = useCallback(async () => {
        if (updateStatus?.latestVersion) {
            await UpdateService.skipVersion(updateStatus.latestVersion);
            setUpdateStatus(null);
        }
    }, [updateStatus]);

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {/* Current Selection Card */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Current Selection</Text>

                {selectedProviderId && selectedModel ? (
                    <TouchableOpacity
                        style={styles.currentSelectionCard}
                        onPress={() => router.push(`/settings/provider/${selectedProviderId}`)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.currentProviderIcon, { backgroundColor: providerColor }]}>
                            <Ionicons
                                name={currentProvider?.iconName as any}
                                size={24}
                                color="#FFFFFF"
                            />
                        </View>
                        <View style={styles.currentInfo}>
                            <Text style={styles.currentProviderName}>{currentProvider?.name}</Text>
                            <Text style={styles.currentModelName} numberOfLines={1}>
                                {selectedModel}
                            </Text>
                        </View>
                        <View style={styles.changeButton}>
                            <Text style={styles.changeButtonText}>Change</Text>
                            <Ionicons name="chevron-forward" size={16} color={Theme.primary[500]} />
                        </View>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.noSelectionCard}>
                        <Ionicons name="alert-circle-outline" size={24} color={Theme.semantic.warning} />
                        <View style={styles.noSelectionInfo}>
                            <Text style={styles.noSelectionTitle}>No Model Selected</Text>
                            <Text style={styles.noSelectionSubtitle}>
                                Configure a provider below to get started
                            </Text>
                        </View>
                    </View>
                )}
            </View>

            {/* Providers */}
            <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>API Providers</Text>
                    <Text style={styles.configuredBadge}>
                        {configuredCount}/{providers.length} configured
                    </Text>
                </View>
                <Text style={styles.sectionSubtitle}>
                    Configure your API keys to unlock different AI models
                </Text>

                {providers.map((provider) => (
                    <ProviderCard
                        key={provider.id}
                        provider={provider}
                        isConfigured={hasApiKey[provider.id]}
                        isSelected={selectedProviderId === provider.id}
                        onPress={() => handleProviderPress(provider.id)}
                    />
                ))}
            </View>

            {/* About */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>About</Text>
                <View style={styles.aboutCard}>
                    <LinearGradient
                        colors={[Theme.primary[500], Theme.accent.purple]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.aboutIcon}
                    >
                        <Ionicons name="chatbubbles" size={28} color="#FFFFFF" />
                    </LinearGradient>
                    <Text style={styles.appName}>MyLLM</Text>
                    <Text style={styles.appVersion}>Version {currentVersion}</Text>

                    {/* Update Check Section */}
                    <TouchableOpacity
                        style={styles.updateCheckButton}
                        onPress={handleCheckUpdate}
                        disabled={isCheckingUpdate}
                    >
                        {isCheckingUpdate ? (
                            <ActivityIndicator size="small" color={Theme.primary[500]} />
                        ) : (
                            <Ionicons name="refresh" size={18} color={Theme.primary[500]} />
                        )}
                        <Text style={styles.updateCheckText}>
                            {isCheckingUpdate ? 'Checking...' : 'Check for Updates'}
                        </Text>
                    </TouchableOpacity>

                    {/* Update Status */}
                    {updateStatus && (
                        <View style={[
                            styles.updateStatusCard,
                            updateStatus.isUpdateAvailable ? styles.updateAvailable : styles.updateCurrent
                        ]}>
                            <Ionicons
                                name={updateStatus.isUpdateAvailable ? 'arrow-up-circle' : 'checkmark-circle'}
                                size={20}
                                color={updateStatus.isUpdateAvailable ? Theme.primary[500] : Theme.semantic.success}
                            />
                            <Text style={styles.updateStatusText}>
                                {updateStatus.isUpdateAvailable
                                    ? `Update available: v${updateStatus.latestVersion}`
                                    : 'You\'re on the latest version'}
                            </Text>
                            {updateStatus.isUpdateAvailable && (
                                <View style={styles.updateActions}>
                                    <TouchableOpacity style={styles.skipButton} onPress={handleSkipVersion}>
                                        <Text style={styles.skipButtonText}>Skip</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.downloadButton} onPress={handleDownloadUpdate}>
                                        <Text style={styles.downloadButtonText}>Download</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    )}

                    <Text style={styles.appDescription}>
                        Your personal AI chat companion.{'\n'}
                        Bring your own API keys, chat privately.
                    </Text>

                    <View style={styles.featureRow}>
                        <View style={styles.featureItem}>
                            <Ionicons name="shield-checkmark" size={18} color={Theme.semantic.success} />
                            <Text style={styles.featureText}>Private</Text>
                        </View>
                        <View style={styles.featureItem}>
                            <Ionicons name="flash" size={18} color={Theme.accent.orange} />
                            <Text style={styles.featureText}>Fast</Text>
                        </View>
                        <View style={styles.featureItem}>
                            <Ionicons name="infinite" size={18} color={Theme.accent.teal} />
                            <Text style={styles.featureText}>Unlimited</Text>
                        </View>
                    </View>
                </View>
            </View>

            <View style={styles.bottomSpacer} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Theme.colors.background,
    },
    section: {
        marginTop: Theme.spacing.xl,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginHorizontal: Theme.spacing.xl,
        marginBottom: Theme.spacing.xs,
    },
    sectionTitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginHorizontal: Theme.spacing.xl,
        marginBottom: Theme.spacing.sm,
    },
    configuredBadge: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.xs,
        backgroundColor: Theme.colors.surfaceElevated,
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: Theme.spacing.xs,
        borderRadius: Theme.borderRadius.sm,
    },
    sectionSubtitle: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.sm,
        marginHorizontal: Theme.spacing.xl,
        marginBottom: Theme.spacing.md,
    },
    // Current selection
    currentSelectionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceElevated,
        marginHorizontal: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.xl,
        padding: Theme.spacing.lg,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    currentProviderIcon: {
        width: 48,
        height: 48,
        borderRadius: Theme.borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    currentInfo: {
        flex: 1,
        marginLeft: Theme.spacing.md,
    },
    currentProviderName: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.lg,
        fontWeight: '600',
    },
    currentModelName: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: 2,
    },
    changeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    changeButtonText: {
        color: Theme.primary[500],
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '500',
    },
    noSelectionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.semantic.warning + '15',
        marginHorizontal: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.xl,
        padding: Theme.spacing.lg,
        borderWidth: 1,
        borderColor: Theme.semantic.warning + '30',
        gap: Theme.spacing.md,
    },
    noSelectionInfo: {
        flex: 1,
    },
    noSelectionTitle: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    noSelectionSubtitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: 2,
    },
    // About
    aboutCard: {
        backgroundColor: Theme.colors.surfaceElevated,
        marginHorizontal: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.xl,
        padding: Theme.spacing.xl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    aboutIcon: {
        width: 64,
        height: 64,
        borderRadius: Theme.borderRadius.xl,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Theme.spacing.lg,
    },
    appName: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.xxl,
        fontWeight: 'bold',
    },
    appVersion: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: Theme.spacing.xs,
    },
    appDescription: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.md,
        marginTop: Theme.spacing.md,
        textAlign: 'center',
        lineHeight: Theme.typography.fontSize.md * 1.5,
    },
    featureRow: {
        flexDirection: 'row',
        gap: Theme.spacing.xl,
        marginTop: Theme.spacing.xl,
    },
    featureItem: {
        alignItems: 'center',
        gap: Theme.spacing.xs,
    },
    featureText: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.xs,
        fontWeight: '500',
    },
    // Update check styles
    updateCheckButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Theme.spacing.sm,
        marginTop: Theme.spacing.lg,
        paddingVertical: Theme.spacing.sm,
        paddingHorizontal: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.md,
        borderWidth: 1,
        borderColor: Theme.primary[500] + '40',
        backgroundColor: Theme.primary[500] + '10',
    },
    updateCheckText: {
        color: Theme.primary[500],
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '500',
    },
    updateStatusCard: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: Theme.spacing.sm,
        marginTop: Theme.spacing.md,
        padding: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        width: '100%',
    },
    updateAvailable: {
        backgroundColor: Theme.primary[500] + '15',
        borderWidth: 1,
        borderColor: Theme.primary[500] + '30',
    },
    updateCurrent: {
        backgroundColor: Theme.semantic.success + '15',
        borderWidth: 1,
        borderColor: Theme.semantic.success + '30',
    },
    updateStatusText: {
        flex: 1,
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.sm,
    },
    updateActions: {
        flexDirection: 'row',
        gap: Theme.spacing.sm,
        width: '100%',
        marginTop: Theme.spacing.sm,
    },
    skipButton: {
        paddingVertical: Theme.spacing.xs,
        paddingHorizontal: Theme.spacing.md,
    },
    skipButtonText: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
    },
    downloadButton: {
        flex: 1,
        backgroundColor: Theme.primary[500],
        paddingVertical: Theme.spacing.sm,
        paddingHorizontal: Theme.spacing.md,
        borderRadius: Theme.borderRadius.sm,
        alignItems: 'center',
    },
    downloadButtonText: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
    },
    bottomSpacer: {
        height: Theme.spacing.xxxl,
    },
});
