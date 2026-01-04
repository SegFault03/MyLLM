// Chat Input Component - Premium text input with send/stop buttons
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import Theme from '../theme';

interface ChatInputProps {
    onSend: (message: string) => void;
    onStop?: () => void;
    isStreaming?: boolean;
    disabled?: boolean;
    placeholder?: string;
}

export function ChatInput({
    onSend,
    onStop,
    isStreaming = false,
    disabled = false,
    placeholder = 'Type a message...',
}: ChatInputProps) {
    const [text, setText] = useState('');
    const [isFocused, setIsFocused] = useState(false);

    const handleSend = () => {
        const trimmed = text.trim();
        if (trimmed && !isStreaming && !disabled) {
            onSend(trimmed);
            setText('');
        }
    };

    const handleStop = () => {
        if (onStop && isStreaming) {
            onStop();
        }
    };

    const hasText = text.trim().length > 0;

    return (
        <View style={styles.container}>
            <View style={[
                styles.inputContainer,
                isFocused && styles.inputContainerFocused,
                hasText && styles.inputContainerActive,
            ]}>
                <TextInput
                    style={styles.input}
                    value={text}
                    onChangeText={setText}
                    placeholder={placeholder}
                    placeholderTextColor={Theme.colors.textTertiary}
                    multiline
                    maxLength={10000}
                    editable={!isStreaming && !disabled}
                    returnKeyType="default"
                    textAlignVertical="center"
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                />

                {isStreaming ? (
                    <TouchableOpacity
                        style={[styles.button, styles.stopButton]}
                        onPress={handleStop}
                        activeOpacity={0.7}
                    >
                        <View style={styles.stopIcon} />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[
                            styles.button,
                            hasText ? styles.sendButtonActive : styles.sendButton,
                            disabled && styles.buttonDisabled,
                        ]}
                        onPress={handleSend}
                        disabled={!hasText || disabled}
                        activeOpacity={0.7}
                    >
                        {disabled ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Ionicons
                                name="arrow-up"
                                size={20}
                                color={hasText ? '#FFFFFF' : Theme.colors.textTertiary}
                            />
                        )}
                    </TouchableOpacity>
                )}
            </View>

            {/* Subtle hint */}
            {!isStreaming && !disabled && (
                <View style={styles.hintContainer}>
                    <Ionicons name="return-down-back" size={12} color={Theme.colors.textTertiary} />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: Theme.spacing.lg,
        paddingTop: Theme.spacing.sm,
        paddingBottom: Theme.spacing.lg,
        backgroundColor: Theme.colors.background,
        borderTopWidth: 1,
        borderTopColor: Theme.colors.border,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.xl,
        paddingLeft: Theme.spacing.lg,
        paddingRight: Theme.spacing.xs,
        paddingVertical: Theme.spacing.xs,
        minHeight: 52,
        borderWidth: 1,
        borderColor: Theme.colors.border,
    },
    inputContainerFocused: {
        borderColor: Theme.primary[500],
        backgroundColor: Theme.colors.surface,
    },
    inputContainerActive: {
        borderColor: Theme.primary[400],
    },
    input: {
        flex: 1,
        color: Theme.colors.textPrimary,
        fontSize: Theme.typography.fontSize.md,
        maxHeight: 120,
        minHeight: 40,
        paddingVertical: Theme.spacing.sm,
        paddingTop: Theme.spacing.sm,
        lineHeight: Theme.typography.fontSize.md * 1.4,
    },
    button: {
        width: 40,
        height: 40,
        borderRadius: Theme.borderRadius.full,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: Theme.spacing.sm,
        marginBottom: 2,
    },
    sendButton: {
        backgroundColor: Theme.colors.surfaceOverlay,
    },
    sendButtonActive: {
        backgroundColor: Theme.primary[500],
    },
    stopButton: {
        backgroundColor: Theme.semantic.error,
    },
    stopIcon: {
        width: 12,
        height: 12,
        backgroundColor: '#FFFFFF',
        borderRadius: 2,
    },
    buttonDisabled: {
        backgroundColor: Theme.colors.surfaceOverlay,
        opacity: 0.6,
    },
    hintContainer: {
        position: 'absolute',
        right: Theme.spacing.lg + 52,
        bottom: Theme.spacing.lg + 14,
        opacity: 0.5,
    },
});
