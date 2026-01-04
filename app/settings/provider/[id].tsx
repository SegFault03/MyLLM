// Provider Configuration Screen with Model Grouping
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { getProvider } from '../../../src/providers/registry';
import type { Model, ProviderId } from '../../../src/providers/types';
import { useProviderStore } from '../../../src/store';
import Theme from '../../../src/theme';

const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : Constants.statusBarHeight;
const MODELS_TO_SHOW = 100; // Show more models since they're grouped

// Provider group colors for visual distinction
const PROVIDER_GROUP_COLORS: Record<string, string> = {
    'openai': '#10A37F',
    'anthropic': '#D4A574',
    'google': '#4285F4',
    'meta': '#0668E1',
    'mistral': '#FF7000',
    'deepseek': '#4D6BFE',
    'qwen': '#6366F1',
    'cohere': '#D18EE2',
    'perplexity': '#20B8CD',
    'default': Theme.primary[500],
};

// Function to extract provider group from model id/name
// Models are typically formatted as "provider/model-name"
function getModelProviderGroup(model: Model): string {
    const id = model.id;

    // First check if model ID has format "provider/model"
    if (id.includes('/')) {
        const provider = id.split('/')[0];
        // Capitalize first letter
        return provider.charAt(0).toUpperCase() + provider.slice(1);
    }

    // Fallback: try to detect from name/id patterns
    const name = model.name.toLowerCase();
    const idLower = id.toLowerCase();

    if (name.includes('gpt') || idLower.includes('gpt') || name.includes('o1') || name.includes('o3')) {
        return 'OpenAI';
    }
    if (name.includes('claude') || idLower.includes('claude')) {
        return 'Anthropic';
    }
    if (name.includes('gemini') || idLower.includes('gemini')) {
        return 'Google';
    }
    if (name.includes('llama') || idLower.includes('llama')) {
        return 'Meta';
    }
    if (name.includes('mistral') || name.includes('mixtral') || idLower.includes('mistral')) {
        return 'Mistral';
    }
    if (name.includes('deepseek') || idLower.includes('deepseek')) {
        return 'DeepSeek';
    }
    if (name.includes('qwen') || idLower.includes('qwen')) {
        return 'Qwen';
    }

    return 'Other';
}

// Extract just the model name without provider prefix
function getModelDisplayName(model: Model): string {
    const id = model.id;

    // If model ID has format "provider/model", extract just the model part
    if (id.includes('/')) {
        return id.split('/').slice(1).join('/');
    }

    // Otherwise use the original name
    return model.name;
}

function getGroupColor(group: string): string {
    const key = group.toLowerCase();
    return PROVIDER_GROUP_COLORS[key] || PROVIDER_GROUP_COLORS.default;
}

interface GroupedModels {
    [group: string]: Model[];
}

export default function ProviderConfigScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const navigation = useNavigation();
    const searchInputRef = useRef<TextInput>(null);

    const providerId = id as ProviderId;
    const provider = getProvider(providerId);

    const {
        hasApiKey,
        modelsCache,
        selectedProviderId,
        selectedModel,
        isValidating,
        isLoading,
        saveApiKey,
        deleteApiKey,
        selectModel,
        loadModels,
    } = useProviderStore();

    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [isConfigured, setIsConfigured] = useState(false);
    const [modelSearch, setModelSearch] = useState('');
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [showAllModels, setShowAllModels] = useState(false);
    // All groups expanded by default (empty set means none collapsed)
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

    const models = modelsCache[providerId] || [];
    const isSelected = selectedProviderId === providerId;

    // Find current selected model info
    const currentSelectedModel = models.find(m => m.id === selectedModel);

    // Filter models based on search
    const filteredModels = modelSearch.trim()
        ? models.filter(m =>
            m.id.toLowerCase().includes(modelSearch.toLowerCase()) ||
            m.name.toLowerCase().includes(modelSearch.toLowerCase())
        )
        : models;

    // Always try to group models by provider
    const shouldGroupModels = models.length > 5; // Only skip grouping for very small lists

    // Group models by provider
    const groupedModels = useMemo(() => {
        if (!shouldGroupModels) return null; // Return null to indicate flat list mode

        const groups: GroupedModels = {};
        const modelsToGroup = (showAllModels || modelSearch.trim())
            ? filteredModels
            : filteredModels.slice(0, MODELS_TO_SHOW);

        modelsToGroup.forEach(model => {
            const group = getModelProviderGroup(model);
            if (!groups[group]) {
                groups[group] = [];
            }
            groups[group].push(model);
        });

        // Merge single-model groups into "Other"
        const mergedGroups: GroupedModels = {};
        Object.entries(groups).forEach(([group, groupModels]) => {
            if (groupModels.length === 1 && group !== 'Other') {
                if (!mergedGroups['Other']) {
                    mergedGroups['Other'] = [];
                }
                mergedGroups['Other'].push(...groupModels);
            } else {
                mergedGroups[group] = groupModels;
            }
        });

        // Sort groups - put ones with more models first, "Other" last
        const sortedEntries = Object.entries(mergedGroups).sort((a, b) => {
            if (a[0] === 'Other') return 1;
            if (b[0] === 'Other') return -1;
            return b[1].length - a[1].length;
        });

        const sortedGroups: GroupedModels = {};
        sortedEntries.forEach(([group, groupModels]) => {
            sortedGroups[group] = groupModels;
        });

        return sortedGroups;
    }, [filteredModels, showAllModels, modelSearch, shouldGroupModels]);

    // For flat list mode (no grouping)
    const displayedModels = useMemo(() => {
        if (shouldGroupModels) return [];
        return (showAllModels || modelSearch.trim())
            ? filteredModels
            : filteredModels.slice(0, MODELS_TO_SHOW);
    }, [filteredModels, showAllModels, modelSearch, shouldGroupModels]);

    const toggleGroup = (group: string) => {
        setCollapsedGroups((prev: Set<string>) => {
            const next = new Set(prev);
            if (next.has(group)) {
                next.delete(group);
            } else {
                next.add(group);
            }
            return next;
        });
    };

    // Load models immediately when screen opens if configured
    useEffect(() => {
        const configured = hasApiKey[providerId];
        setIsConfigured(configured);
        if (configured) {
            loadModels(providerId);
        }
    }, [providerId, hasApiKey, loadModels]);

    // Update navigation title
    useEffect(() => {
        navigation.setOptions({
            title: provider?.name || 'Provider Settings',
        });
    }, [provider, navigation]);

    const handleSaveKey = async () => {
        if (!apiKey.trim()) {
            Alert.alert('Error', 'Please enter an API key');
            return;
        }

        Keyboard.dismiss();
        const success = await saveApiKey(providerId, apiKey.trim());

        if (success) {
            setApiKey('');
            setIsConfigured(true);
            Alert.alert('Success', 'API key saved and validated successfully');
        } else {
            Alert.alert('Error', 'Invalid API key. Please check and try again.');
        }
    };

    const handleDeleteKey = () => {
        Alert.alert(
            'Delete API Key',
            'Are you sure you want to remove this API key?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteApiKey(providerId);
                        setIsConfigured(false);
                        setApiKey('');
                    },
                },
            ]
        );
    };

    const handleSelectModel = (modelId: string) => {
        selectModel(modelId, providerId);
    };

    const providerColor = Theme.providers[providerId] || Theme.primary[500];

    const renderModelItem = (item: Model, groupColor: string) => {
        const displayName = getModelDisplayName(item);

        return (
            <TouchableOpacity
                key={item.id}
                style={[
                    styles.modelItem,
                    selectedModel === item.id && isSelected && styles.modelItemSelected,
                ]}
                onPress={() => handleSelectModel(item.id)}
            >
                <View style={[styles.modelIndicator, { backgroundColor: groupColor }]} />
                <Text style={styles.modelName} numberOfLines={1}>{displayName}</Text>
                {item.contextWindow && (
                    <View style={styles.contextBadge}>
                        <Text style={styles.modelContext}>
                            {(item.contextWindow / 1000).toFixed(0)}K
                        </Text>
                    </View>
                )}
                {selectedModel === item.id && isSelected && (
                    <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color={Theme.semantic.success}
                    />
                )}
            </TouchableOpacity>
        );
    };

    const renderProviderGroup = (group: string, groupModels: Model[]) => {
        const groupColor = getGroupColor(group);
        // Expanded by default - only collapsed if in collapsedGroups set
        const isExpanded = !collapsedGroups.has(group) || modelSearch.trim().length > 0;
        const selectedInGroup = groupModels.some(m => m.id === selectedModel && isSelected);

        return (
            <View key={group} style={styles.providerGroup}>
                <TouchableOpacity
                    style={[
                        styles.groupHeader,
                        { borderLeftColor: groupColor },
                        selectedInGroup && styles.groupHeaderSelected,
                    ]}
                    onPress={() => toggleGroup(group)}
                >
                    <View style={[styles.groupDot, { backgroundColor: groupColor }]} />
                    <Text style={styles.groupName}>{group}</Text>
                    <Text style={styles.groupCount}>{groupModels.length} models</Text>
                    <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={Theme.colors.textSecondary}
                    />
                </TouchableOpacity>

                {isExpanded && (
                    <View style={styles.groupModels}>
                        {groupModels.map(model => renderModelItem(model, groupColor))}
                    </View>
                )}
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={STATUSBAR_HEIGHT}
        >
            <ScrollView
                style={styles.scrollView}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollContent}
            >
                {/* Provider Info */}
                <View style={styles.header}>
                    <View style={[styles.iconContainer, { backgroundColor: providerColor }]}>
                        <Ionicons name={provider?.iconName as any} size={32} color="#FFFFFF" />
                    </View>
                    <Text style={styles.providerName}>{provider?.name}</Text>
                    <Text style={styles.providerDescription}>{provider?.description}</Text>
                </View>

                {/* API Key Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>API Key</Text>

                    {isConfigured ? (
                        <View style={styles.configuredContainer}>
                            <View style={styles.configuredBadge}>
                                <Ionicons name="checkmark-circle" size={20} color={Theme.semantic.success} />
                                <Text style={styles.configuredText}>API Key Configured</Text>
                            </View>
                            <TouchableOpacity
                                style={styles.deleteButton}
                                onPress={handleDeleteKey}
                            >
                                <Text style={styles.deleteButtonText}>Remove API Key</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.inputContainer}>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={styles.input}
                                    value={apiKey}
                                    onChangeText={setApiKey}
                                    placeholder="Enter your API key"
                                    placeholderTextColor={Theme.colors.textTertiary}
                                    secureTextEntry={!showKey}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                                <TouchableOpacity
                                    style={styles.eyeButton}
                                    onPress={() => setShowKey(!showKey)}
                                >
                                    <Ionicons
                                        name={showKey ? 'eye-off' : 'eye'}
                                        size={20}
                                        color={Theme.colors.textTertiary}
                                    />
                                </TouchableOpacity>
                            </View>
                            <TouchableOpacity
                                style={[styles.saveButton, isValidating && styles.buttonDisabled]}
                                onPress={handleSaveKey}
                                disabled={isValidating}
                            >
                                {isValidating ? (
                                    <ActivityIndicator color="#FFFFFF" size="small" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Validate & Save</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Model Selection */}
                {isConfigured && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Model Selection</Text>
                            {isLoading && (
                                <ActivityIndicator color={Theme.primary[500]} size="small" />
                            )}
                        </View>

                        {/* Current Selection Display */}
                        {currentSelectedModel && isSelected && (
                            <View style={styles.currentModelCard}>
                                <View style={styles.currentModelHeader}>
                                    <Ionicons name="checkmark-circle" size={18} color={Theme.semantic.success} />
                                    <Text style={styles.currentModelLabel}>Currently Selected</Text>
                                </View>
                                <Text style={styles.currentModelName}>{currentSelectedModel.name}</Text>
                                {currentSelectedModel.contextWindow && (
                                    <Text style={styles.currentModelContext}>
                                        {(currentSelectedModel.contextWindow / 1000).toFixed(0)}K context window
                                    </Text>
                                )}
                            </View>
                        )}

                        {!isSelected && !isLoading && models.length > 0 && (
                            <TouchableOpacity
                                style={styles.selectProviderButton}
                                onPress={() => selectModel(models[0]?.id, providerId)}
                            >
                                <Text style={styles.selectProviderText}>
                                    Use {provider?.name} as Default
                                </Text>
                            </TouchableOpacity>
                        )}

                        {isLoading && models.length === 0 ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator color={Theme.primary[500]} size="large" />
                                <Text style={styles.loadingText}>Loading models...</Text>
                            </View>
                        ) : models.length > 0 ? (
                            <>
                                {/* Search Bar */}
                                <View style={[
                                    styles.searchContainer,
                                    isSearchFocused && styles.searchContainerFocused
                                ]}>
                                    <Ionicons
                                        name="search"
                                        size={18}
                                        color={isSearchFocused ? Theme.primary[500] : Theme.colors.textTertiary}
                                    />
                                    <TextInput
                                        ref={searchInputRef}
                                        style={styles.searchInput}
                                        value={modelSearch}
                                        onChangeText={setModelSearch}
                                        placeholder={`Search ${models.length} models...`}
                                        placeholderTextColor={Theme.colors.textTertiary}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onFocus={() => setIsSearchFocused(true)}
                                        onBlur={() => setIsSearchFocused(false)}
                                    />
                                    {modelSearch.length > 0 && (
                                        <TouchableOpacity onPress={() => setModelSearch('')}>
                                            <Ionicons
                                                name="close-circle"
                                                size={18}
                                                color={Theme.colors.textTertiary}
                                            />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {/* Model count */}
                                <Text style={styles.modelCount}>
                                    {modelSearch
                                        ? `${filteredModels.length} of ${models.length} models`
                                        : shouldGroupModels && groupedModels
                                            ? `${Object.keys(groupedModels).length} providers • ${models.length} models`
                                            : `${models.length} models`}
                                </Text>

                                {/* Model list - no nested scroll, parent handles it */}
                                <View style={styles.modelListContainer}>
                                    <View style={styles.modelScrollView}>
                                        {/* Grouped mode */}
                                        {shouldGroupModels && groupedModels && Object.entries(groupedModels).map(([group, groupModels]) =>
                                            renderProviderGroup(group, groupModels)
                                        )}

                                        {/* Flat list mode */}
                                        {!shouldGroupModels && displayedModels.map((model) =>
                                            renderModelItem(model, Theme.primary[500])
                                        )}

                                        {filteredModels.length === 0 && modelSearch && (
                                            <Text style={styles.noModelsText}>
                                                No models match "{modelSearch}"
                                            </Text>
                                        )}
                                    </View>
                                </View>

                                {/* Show more button - outside the container */}
                                {!showAllModels && !modelSearch && filteredModels.length > MODELS_TO_SHOW && (
                                    <TouchableOpacity
                                        style={styles.showMoreButton}
                                        onPress={() => setShowAllModels(true)}
                                    >
                                        <Text style={styles.showMoreText}>
                                            Show all {filteredModels.length} models
                                        </Text>
                                        <Ionicons name="chevron-down" size={16} color={Theme.primary[500]} />
                                    </TouchableOpacity>
                                )}
                            </>
                        ) : (
                            <Text style={styles.noModelsText}>
                                No models available
                            </Text>
                        )}
                    </View>
                )}

                {/* Documentation Link */}
                <View style={styles.section}>
                    <TouchableOpacity style={styles.docsLink}>
                        <Ionicons name="document-text-outline" size={18} color={Theme.primary[400]} />
                        <Text style={styles.docsLinkText}>View API Documentation</Text>
                        <Ionicons name="open-outline" size={16} color={Theme.primary[400]} />
                    </TouchableOpacity>
                </View>

                <View style={styles.bottomSpacer} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Theme.colors.background,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: Theme.spacing.xl,
    },
    header: {
        alignItems: 'center',
        paddingVertical: Theme.spacing.xl,
        paddingHorizontal: Theme.spacing.lg,
    },
    iconContainer: {
        width: 72,
        height: 72,
        borderRadius: Theme.borderRadius.xl,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Theme.spacing.lg,
    },
    providerName: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.xxl,
        fontWeight: 'bold',
    },
    providerDescription: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.md,
        marginTop: Theme.spacing.xs,
        textAlign: 'center',
    },
    section: {
        marginTop: Theme.spacing.lg,
        paddingHorizontal: Theme.spacing.lg,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: Theme.spacing.md,
    },
    sectionTitle: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    inputContainer: {
        gap: Theme.spacing.md,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.lg,
        paddingHorizontal: Theme.spacing.lg,
    },
    input: {
        flex: 1,
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        paddingVertical: Theme.spacing.lg,
    },
    eyeButton: {
        padding: Theme.spacing.sm,
    },
    saveButton: {
        backgroundColor: Theme.primary[500],
        paddingVertical: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.lg,
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    configuredContainer: {
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.lg,
        padding: Theme.spacing.lg,
    },
    configuredBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
    },
    configuredText: {
        color: Theme.semantic.success,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '500',
    },
    deleteButton: {
        marginTop: Theme.spacing.lg,
        paddingVertical: Theme.spacing.md,
        paddingHorizontal: Theme.spacing.lg,
        alignItems: 'center',
        borderRadius: Theme.borderRadius.md,
        borderWidth: 1,
        borderColor: Theme.semantic.error + '50',
        backgroundColor: Theme.semantic.error + '10',
    },
    deleteButtonText: {
        color: Theme.semantic.error,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '500',
    },
    // Current model card
    currentModelCard: {
        backgroundColor: Theme.semantic.success + '15',
        borderRadius: Theme.borderRadius.lg,
        padding: Theme.spacing.lg,
        marginBottom: Theme.spacing.lg,
        borderWidth: 1,
        borderColor: Theme.semantic.success + '40',
    },
    currentModelHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.sm,
        marginBottom: Theme.spacing.sm,
    },
    currentModelLabel: {
        color: Theme.semantic.success,
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '600',
    },
    currentModelName: {
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.lg,
        fontWeight: '600',
    },
    currentModelContext: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        marginTop: Theme.spacing.xs,
    },
    selectProviderButton: {
        backgroundColor: Theme.primary[500],
        paddingVertical: Theme.spacing.lg,
        borderRadius: Theme.borderRadius.lg,
        alignItems: 'center',
        marginBottom: Theme.spacing.lg,
    },
    selectProviderText: {
        color: '#FFFFFF',
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: Theme.spacing.xxl,
        gap: Theme.spacing.md,
    },
    loadingText: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.md,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.lg,
        paddingHorizontal: Theme.spacing.lg,
        marginBottom: Theme.spacing.lg,
        gap: Theme.spacing.sm,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    searchContainerFocused: {
        borderColor: Theme.primary[500],
        borderWidth: 2,
    },
    searchInput: {
        flex: 1,
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        paddingVertical: Theme.spacing.lg,
    },
    modelCount: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.sm,
        marginBottom: Theme.spacing.md,
        fontWeight: '500',
    },
    modelListContainer: {
        borderRadius: Theme.borderRadius.xl,
        backgroundColor: Theme.colors.surface,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    modelScrollView: {
        padding: Theme.spacing.md,
        paddingBottom: 24,
    },
    // Provider groups
    providerGroup: {
        marginBottom: Theme.spacing.sm,
    },
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceElevated,
        paddingHorizontal: Theme.spacing.md,
        paddingVertical: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        borderLeftWidth: 3,
        gap: Theme.spacing.sm,
    },
    groupHeaderSelected: {
        backgroundColor: Theme.colors.surfaceOverlay,
    },
    groupDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    groupName: {
        flex: 1,
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    groupCount: {
        color: Theme.colors.textTertiary,
        fontSize: Theme.typography.fontSize.sm,
    },
    groupModels: {
        paddingLeft: Theme.spacing.md,
        paddingTop: Theme.spacing.sm,
    },
    modelItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Theme.colors.surfaceElevated,
        paddingHorizontal: Theme.spacing.md,
        paddingVertical: Theme.spacing.md,
        borderRadius: Theme.borderRadius.md,
        marginBottom: Theme.spacing.xs,
        gap: Theme.spacing.sm,
    },
    modelItemSelected: {
        borderWidth: 2,
        borderColor: Theme.semantic.success,
        backgroundColor: Theme.semantic.success + '15',
    },
    modelIndicator: {
        width: 4,
        height: 20,
        borderRadius: 2,
    },
    modelName: {
        flex: 1,
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.sm,
        fontWeight: '500',
    },
    contextBadge: {
        backgroundColor: Theme.colors.surfaceOverlay,
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: Theme.spacing.xs,
        borderRadius: Theme.borderRadius.sm,
    },
    modelContext: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.xs,
        fontWeight: '500',
    },
    noModelsText: {
        color: Theme.colors.textSecondary,
        fontSize: Theme.typography.fontSize.md,
        textAlign: 'center',
        paddingVertical: Theme.spacing.xl,
    },
    showMoreButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Theme.spacing.xs,
        paddingVertical: Theme.spacing.sm,
        marginTop: Theme.spacing.xs,
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.md,
        borderWidth: 1,
        borderColor: Theme.primary[500] + '50',
    },
    showMoreText: {
        color: Theme.primary[500],
        fontSize: Theme.typography.fontSize.md,
        fontWeight: '600',
    },
    docsLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Theme.spacing.sm,
        paddingVertical: Theme.spacing.lg,
    },
    docsLinkText: {
        color: Theme.primary[400],
        fontSize: Theme.typography.fontSize.md,
    },
    bottomSpacer: {
        height: Theme.spacing.xxxl,
    },
});
