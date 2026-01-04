// Update Service - Check for app updates from GitHub releases
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { Linking } from 'react-native';

// GitHub repository info - UPDATE THIS for your repo
const GITHUB_OWNER = 'SegFault03';
const GITHUB_REPO = 'MyLLM';

const STORAGE_KEYS = {
    SKIPPED_VERSION: 'myllm_skipped_version',
    LAST_CHECK: 'myllm_last_update_check',
};

// Minimum time between auto-checks (1 hour in ms)
const CHECK_INTERVAL = 60 * 60 * 1000;

export interface ReleaseInfo {
    version: string;
    tagName: string;
    name: string;
    body: string;
    publishedAt: string;
    downloadUrl: string | null;
    htmlUrl: string;
}

export interface UpdateStatus {
    isUpdateAvailable: boolean;
    currentVersion: string;
    latestVersion: string | null;
    releaseInfo: ReleaseInfo | null;
    error: string | null;
}

/**
 * Get the current app version
 */
export function getCurrentVersion(): string {
    return Application.nativeApplicationVersion || '1.0.0';
}

/**
 * Compare two semver versions
 * Returns: 1 if v1 > v2, -1 if v1 < v2, 0 if equal
 */
function compareVersions(v1: string, v2: string): number {
    const parts1 = v1.replace(/^v/, '').split('.').map(Number);
    const parts2 = v2.replace(/^v/, '').split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
        const p1 = parts1[i] || 0;
        const p2 = parts2[i] || 0;
        if (p1 > p2) return 1;
        if (p1 < p2) return -1;
    }
    return 0;
}

/**
 * Fetch the latest release from GitHub
 */
export async function fetchLatestRelease(): Promise<ReleaseInfo | null> {
    try {
        const response = await fetch(
            `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
            {
                headers: {
                    'Accept': 'application/vnd.github.v3+json',
                    'User-Agent': 'MyLLM-App',
                },
            }
        );

        if (!response.ok) {
            if (response.status === 404) {
                // No releases yet
                return null;
            }
            throw new Error(`GitHub API error: ${response.status}`);
        }

        const data = await response.json();

        // Find APK asset
        const apkAsset = data.assets?.find((asset: any) =>
            asset.name.endsWith('.apk')
        );

        return {
            version: data.tag_name.replace(/^v/, ''),
            tagName: data.tag_name,
            name: data.name,
            body: data.body || '',
            publishedAt: data.published_at,
            downloadUrl: apkAsset?.browser_download_url || null,
            htmlUrl: data.html_url,
        };
    } catch (error) {
        console.error('Failed to fetch latest release:', error);
        return null;
    }
}

/**
 * Check if an update is available
 */
export async function checkForUpdate(ignoreSkipped = false): Promise<UpdateStatus> {
    const currentVersion = getCurrentVersion();

    try {
        const release = await fetchLatestRelease();

        if (!release) {
            return {
                isUpdateAvailable: false,
                currentVersion,
                latestVersion: null,
                releaseInfo: null,
                error: null,
            };
        }

        // Check if user skipped this version
        if (!ignoreSkipped) {
            const skippedVersion = await AsyncStorage.getItem(STORAGE_KEYS.SKIPPED_VERSION);
            if (skippedVersion === release.version) {
                return {
                    isUpdateAvailable: false,
                    currentVersion,
                    latestVersion: release.version,
                    releaseInfo: release,
                    error: null,
                };
            }
        }

        const isUpdateAvailable = compareVersions(release.version, currentVersion) > 0;

        return {
            isUpdateAvailable,
            currentVersion,
            latestVersion: release.version,
            releaseInfo: release,
            error: null,
        };
    } catch (error) {
        return {
            isUpdateAvailable: false,
            currentVersion,
            latestVersion: null,
            releaseInfo: null,
            error: (error as Error).message,
        };
    }
}

/**
 * Check if we should auto-check (rate limiting)
 */
export async function shouldAutoCheck(): Promise<boolean> {
    try {
        const lastCheck = await AsyncStorage.getItem(STORAGE_KEYS.LAST_CHECK);
        if (!lastCheck) return true;

        const elapsed = Date.now() - parseInt(lastCheck, 10);
        return elapsed > CHECK_INTERVAL;
    } catch {
        return true;
    }
}

/**
 * Mark that we just checked for updates
 */
export async function markChecked(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_CHECK, Date.now().toString());
}

/**
 * Skip a specific version
 */
export async function skipVersion(version: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SKIPPED_VERSION, version);
}

/**
 * Clear skipped version
 */
export async function clearSkippedVersion(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.SKIPPED_VERSION);
}

/**
 * Download APK - Opens browser for download (more reliable than in-app)
 */
export function downloadUpdate(downloadUrl: string): void {
    Linking.openURL(downloadUrl);
}

/**
 * Open the release page in browser
 */
export function openReleasePage(htmlUrl: string): void {
    Linking.openURL(htmlUrl);
}

