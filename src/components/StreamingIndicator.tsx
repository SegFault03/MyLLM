// Streaming Indicator Component - Animated dots while streaming
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Theme from '../theme';

interface StreamingIndicatorProps {
    isVisible: boolean;
}

export function StreamingIndicator({ isVisible }: StreamingIndicatorProps) {
    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isVisible) {
            const createAnimation = (animatedValue: Animated.Value, delay: number) => {
                return Animated.loop(
                    Animated.sequence([
                        Animated.delay(delay),
                        Animated.timing(animatedValue, {
                            toValue: 1,
                            duration: 300,
                            useNativeDriver: true,
                        }),
                        Animated.timing(animatedValue, {
                            toValue: 0,
                            duration: 300,
                            useNativeDriver: true,
                        }),
                    ])
                );
            };

            const animation = Animated.parallel([
                createAnimation(dot1, 0),
                createAnimation(dot2, 150),
                createAnimation(dot3, 300),
            ]);

            animation.start();

            return () => {
                animation.stop();
            };
        }
    }, [isVisible, dot1, dot2, dot3]);

    if (!isVisible) return null;

    return (
        <View style={styles.container}>
            <View style={styles.bubble}>
                <Animated.View
                    style={[
                        styles.dot,
                        { opacity: Animated.add(0.3, Animated.multiply(dot1, 0.7)) },
                    ]}
                />
                <Animated.View
                    style={[
                        styles.dot,
                        { opacity: Animated.add(0.3, Animated.multiply(dot2, 0.7)) },
                    ]}
                />
                <Animated.View
                    style={[
                        styles.dot,
                        { opacity: Animated.add(0.3, Animated.multiply(dot3, 0.7)) },
                    ]}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.sm,
        alignItems: 'flex-start',
    },
    bubble: {
        flexDirection: 'row',
        backgroundColor: Theme.colors.surfaceElevated,
        borderRadius: Theme.borderRadius.lg,
        borderBottomLeftRadius: Theme.borderRadius.xs,
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.md,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Theme.colors.textSecondary,
        marginHorizontal: 3,
    },
});
