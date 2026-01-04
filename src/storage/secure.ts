// Secure Storage for API Keys
import * as SecureStore from 'expo-secure-store';
import type { ProviderConfig, ProviderId } from '../providers/types';

const KEY_PREFIX = 'myllm_provider_';

export async function saveProviderConfig(
    providerId: ProviderId,
    config: ProviderConfig
): Promise<void> {
    const key = `${KEY_PREFIX}${providerId}`;
    await SecureStore.setItemAsync(key, JSON.stringify(config));
}

export async function getProviderConfig(
    providerId: ProviderId
): Promise<ProviderConfig | null> {
    const key = `${KEY_PREFIX}${providerId}`;
    const data = await SecureStore.getItemAsync(key);
    if (!data) return null;
    try {
        return JSON.parse(data) as ProviderConfig;
    } catch {
        return null;
    }
}

export async function deleteProviderConfig(
    providerId: ProviderId
): Promise<void> {
    const key = `${KEY_PREFIX}${providerId}`;
    await SecureStore.deleteItemAsync(key);
}

export async function hasApiKey(providerId: ProviderId): Promise<boolean> {
    const config = await getProviderConfig(providerId);
    return !!config?.apiKey;
}

export async function getAllProviderConfigs(): Promise<Map<ProviderId, ProviderConfig>> {
    const providers: ProviderId[] = [
        'openai', 'openrouter', 'gemini', 'anthropic', 'nvidia-nim', 'electronhub'
    ];

    const configs = new Map<ProviderId, ProviderConfig>();

    for (const providerId of providers) {
        const config = await getProviderConfig(providerId);
        if (config) {
            configs.set(providerId, config);
        }
    }

    return configs;
}
