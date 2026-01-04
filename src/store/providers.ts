// Provider Store - Manages provider configurations and selections
import { create } from 'zustand';
import { getProviderAdapter } from '../providers';
import type { Model, ProviderId } from '../providers/types';
import * as SecureStorage from '../storage/secure';

interface ProviderState {
    // Current selection
    selectedProviderId: ProviderId | null;
    selectedModel: string | null;

    // Cached models per provider
    modelsCache: Record<ProviderId, Model[]>;

    // API key status per provider
    hasApiKey: Record<ProviderId, boolean>;

    // Loading states
    isLoading: boolean;
    isValidating: boolean;
    error: string | null;

    // Actions
    initialize: () => Promise<void>;
    selectProvider: (providerId: ProviderId) => Promise<void>;
    selectModel: (modelId: string, providerId?: ProviderId) => void;
    saveApiKey: (providerId: ProviderId, apiKey: string) => Promise<boolean>;
    deleteApiKey: (providerId: ProviderId) => Promise<void>;
    loadModels: (providerId: ProviderId, forceRefresh?: boolean) => Promise<void>;
    getApiKey: (providerId: ProviderId) => Promise<string | null>;
}

export const useProviderStore = create<ProviderState>((set, get) => ({
    selectedProviderId: null,
    selectedModel: null,
    modelsCache: {} as Record<ProviderId, Model[]>,
    hasApiKey: {
        openai: false,
        openrouter: false,
        gemini: false,
        anthropic: false,
        'nvidia-nim': false,
        electronhub: false,
    },
    isLoading: false,
    isValidating: false,
    error: null,

    initialize: async () => {
        set({ isLoading: true });

        try {
            const configs = await SecureStorage.getAllProviderConfigs();
            const hasApiKey = { ...get().hasApiKey };

            for (const [providerId, config] of configs.entries()) {
                hasApiKey[providerId] = !!config.apiKey;
            }

            // Find first provider with API key
            const firstConfigured = Object.entries(hasApiKey)
                .find(([_, has]) => has)?.[0] as ProviderId | undefined;

            set({
                hasApiKey,
                selectedProviderId: firstConfigured || null,
                isLoading: false,
            });

            // Load models for selected provider
            if (firstConfigured) {
                await get().loadModels(firstConfigured);
            }
        } catch (error) {
            set({ isLoading: false, error: 'Failed to initialize providers' });
        }
    },

    selectProvider: async (providerId: ProviderId) => {
        const currentModels = get().modelsCache[providerId];
        // Set provider immediately, model will be set after loading
        set({
            selectedProviderId: providerId,
            selectedModel: currentModels?.[0]?.id || null
        });
        await get().loadModels(providerId);
    },

    selectModel: (modelId: string, providerId?: ProviderId) => {
        // If providerId is passed, also update the selected provider
        if (providerId && providerId !== get().selectedProviderId) {
            set({ selectedProviderId: providerId, selectedModel: modelId });
        } else {
            set({ selectedModel: modelId });
        }
    },

    saveApiKey: async (providerId: ProviderId, apiKey: string) => {
        set({ isValidating: true, error: null });

        try {
            const adapter = getProviderAdapter(providerId);
            const isValid = await adapter.validateApiKey(apiKey);

            if (!isValid) {
                set({ isValidating: false, error: 'Invalid API key' });
                return false;
            }

            await SecureStorage.saveProviderConfig(providerId, { apiKey });

            const hasApiKey = { ...get().hasApiKey };
            hasApiKey[providerId] = true;

            set({
                hasApiKey,
                isValidating: false,
                selectedProviderId: providerId,
            });

            // Load models for new provider
            await get().loadModels(providerId);

            return true;
        } catch (error) {
            set({ isValidating: false, error: 'Failed to save API key' });
            return false;
        }
    },

    deleteApiKey: async (providerId: ProviderId) => {
        await SecureStorage.deleteProviderConfig(providerId);

        const hasApiKey = { ...get().hasApiKey };
        hasApiKey[providerId] = false;

        const modelsCache = { ...get().modelsCache };
        delete modelsCache[providerId];

        set({ hasApiKey, modelsCache });

        // If deleting current provider, select another
        if (get().selectedProviderId === providerId) {
            const nextProvider = Object.entries(hasApiKey)
                .find(([_, has]) => has)?.[0] as ProviderId | undefined;
            set({ selectedProviderId: nextProvider || null, selectedModel: null });
        }
    },

    loadModels: async (providerId: ProviderId, forceRefresh?: boolean) => {
        // Return cached if available and not forcing refresh
        if (!forceRefresh && get().modelsCache[providerId]?.length) {
            const models = get().modelsCache[providerId];
            if (models.length > 0 && !get().selectedModel) {
                set({ selectedModel: models[0].id });
            }
            return;
        }

        set({ isLoading: true });

        try {
            const config = await SecureStorage.getProviderConfig(providerId);
            if (!config?.apiKey) {
                set({ isLoading: false });
                return;
            }

            const adapter = getProviderAdapter(providerId);
            const models = await adapter.getModels(config.apiKey);

            const modelsCache = { ...get().modelsCache };
            modelsCache[providerId] = models;

            // Only update selectedModel if this provider is selected or no model is selected
            const currentProvider = get().selectedProviderId;
            const shouldUpdateModel = currentProvider === providerId || !get().selectedModel;

            set({
                modelsCache,
                selectedModel: shouldUpdateModel ? (models[0]?.id || null) : get().selectedModel,
                isLoading: false,
            });
        } catch (error) {
            set({ isLoading: false, error: 'Failed to load models' });
        }
    },

    getApiKey: async (providerId: ProviderId) => {
        const config = await SecureStorage.getProviderConfig(providerId);
        return config?.apiKey || null;
    },
}));
