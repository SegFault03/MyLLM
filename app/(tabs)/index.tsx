// Home Screen - Premium Conversation List
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import {
  Alert,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ConversationCard } from '../../src/components';
import { getProvider } from '../../src/providers/registry';
import { useConversationsStore, useProviderStore } from '../../src/store';
import Theme from '../../src/theme';

export default function ChatsScreen() {
  const router = useRouter();

  const {
    conversations,
    loadConversations,
    createConversation,
    deleteConversation,
    selectConversation,
  } = useConversationsStore();

  const {
    selectedProviderId,
    selectedModel,
    hasApiKey,
  } = useProviderStore();

  // Get current provider info
  const currentProvider = selectedProviderId ? getProvider(selectedProviderId) : null;
  const providerColor = selectedProviderId
    ? Theme.providers[selectedProviderId as keyof typeof Theme.providers]
    : Theme.primary[500];

  // Refresh conversations when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  const handleNewChat = async () => {
    // Check if a provider is configured
    const hasAnyKey = Object.values(hasApiKey).some(Boolean);

    if (!hasAnyKey) {
      Alert.alert(
        'No Provider Configured',
        'Please configure at least one API provider in Settings first.',
        [
          { text: 'Go to Settings', onPress: () => router.push('/(tabs)/settings') },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    if (!selectedProviderId || !selectedModel) {
      Alert.alert(
        'Select a Provider',
        'Please select a provider and model in Settings first.',
        [
          { text: 'Go to Settings', onPress: () => router.push('/(tabs)/settings') },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    const conversation = await createConversation(selectedProviderId, selectedModel);
    router.push(`/chat/${conversation.id}`);
  };

  const handleSelectConversation = async (id: string) => {
    await selectConversation(id);
    router.push(`/chat/${id}`);
  };

  const handleDeleteConversation = (id: string) => {
    Alert.alert(
      'Delete Conversation',
      'Are you sure you want to delete this conversation?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteConversation(id),
        },
      ]
    );
  };

  const configuredProvidersCount = Object.values(hasApiKey).filter(Boolean).length;

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <LinearGradient
          colors={[Theme.primary[500], Theme.accent.purple]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emptyIconGradient}
        >
          <Ionicons
            name="chatbubbles"
            size={40}
            color="#FFFFFF"
          />
        </LinearGradient>
      </View>

      <Text style={styles.emptyTitle}>
        {configuredProvidersCount === 0 ? 'Welcome to MyLLM' : 'No Conversations Yet'}
      </Text>

      <Text style={styles.emptySubtitle}>
        {configuredProvidersCount === 0
          ? 'Configure an API provider to start chatting with AI models'
          : 'Start a new conversation to chat with your selected AI model'}
      </Text>

      {configuredProvidersCount === 0 ? (
        <TouchableOpacity
          style={styles.setupButton}
          onPress={() => router.push('/(tabs)/settings')}
        >
          <Ionicons name="key-outline" size={18} color="#FFFFFF" />
          <Text style={styles.setupButtonText}>Configure Provider</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={styles.startChatButton}
          onPress={handleNewChat}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.startChatButtonText}>Start New Chat</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Status bar */}
      <TouchableOpacity
        style={styles.statusHeader}
        onPress={() => router.push('/(tabs)/settings')}
        activeOpacity={0.7}
      >
        {selectedProviderId && selectedModel ? (
          <View style={styles.activeProvider}>
            <View style={[styles.providerIcon, { backgroundColor: providerColor }]}>
              <Ionicons
                name={currentProvider?.iconName as any}
                size={14}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>{currentProvider?.name}</Text>
              <Text style={styles.modelName} numberOfLines={1}>
                {selectedModel.length > 30 ? selectedModel.substring(0, 30) + '...' : selectedModel}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Theme.colors.textTertiary} />
          </View>
        ) : (
          <View style={styles.noProvider}>
            <Ionicons name="warning-outline" size={16} color={Theme.semantic.warning} />
            <Text style={styles.noProviderText}>No provider selected</Text>
            <Text style={styles.tapToSetup}>Tap to configure</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Conversations count */}
      {conversations.length > 0 && (
        <Text style={styles.conversationsCount}>
          {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConversationCard
              conversation={item}
              onPress={() => handleSelectConversation(item.id)}
              onDelete={() => handleDeleteConversation(item.id)}
            />
          )}
          contentContainerStyle={
            conversations.length === 0 ? styles.emptyContainer : styles.listContent
          }
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
        />

        {/* FAB */}
        {conversations.length > 0 && (
          <TouchableOpacity
            style={[
              styles.fab,
              (!selectedProviderId || !selectedModel) && styles.fabDisabled,
            ]}
            onPress={handleNewChat}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={
                selectedProviderId && selectedModel
                  ? [Theme.primary[500], Theme.primary[600]]
                  : [Theme.colors.surfaceOverlay, Theme.colors.surfaceOverlay]
              }
              style={styles.fabGradient}
            >
              <Ionicons
                name="add"
                size={28}
                color={selectedProviderId && selectedModel ? '#FFFFFF' : Theme.colors.textTertiary}
              />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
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
  listContent: {
    paddingBottom: Theme.spacing.xxxl + 80,
  },
  emptyContainer: {
    flex: 1,
  },
  headerContainer: {
    paddingBottom: Theme.spacing.md,
  },
  statusHeader: {
    marginHorizontal: Theme.spacing.lg,
    marginTop: Theme.spacing.sm,
    marginBottom: Theme.spacing.md,
  },
  activeProvider: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surfaceElevated,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  providerIcon: {
    width: 32,
    height: 32,
    borderRadius: Theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  providerInfo: {
    flex: 1,
    marginLeft: Theme.spacing.md,
  },
  providerName: {
    color: Theme.colors.textPrimary,
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: '600',
  },
  modelName: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.typography.fontSize.xs,
    marginTop: 2,
  },
  noProvider: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.semantic.warning + '15',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.borderRadius.xl,
    gap: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.semantic.warning + '30',
  },
  noProviderText: {
    flex: 1,
    color: Theme.semantic.warning,
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: '500',
  },
  tapToSetup: {
    color: Theme.semantic.warning,
    fontSize: Theme.typography.fontSize.xs,
  },
  conversationsCount: {
    color: Theme.colors.textTertiary,
    fontSize: Theme.typography.fontSize.sm,
    marginHorizontal: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.xxl,
  },
  emptyIconContainer: {
    marginBottom: Theme.spacing.xl,
  },
  emptyIconGradient: {
    width: 88,
    height: 88,
    borderRadius: Theme.borderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    color: Theme.colors.textPrimary,
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: Theme.colors.textSecondary,
    fontSize: Theme.typography.fontSize.md,
    textAlign: 'center',
    marginTop: Theme.spacing.sm,
    maxWidth: 280,
    lineHeight: Theme.typography.fontSize.md * 1.5,
  },
  setupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.primary[500],
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.full,
    marginTop: Theme.spacing.xl,
  },
  setupButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.md,
    fontWeight: '600',
  },
  startChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.primary[500],
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.full,
    marginTop: Theme.spacing.xl,
  },
  startChatButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.md,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    right: Theme.spacing.xl,
    bottom: Theme.spacing.xl,
    borderRadius: 30,
    ...Theme.shadows.lg,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabDisabled: {
    opacity: 0.5,
  },
});
