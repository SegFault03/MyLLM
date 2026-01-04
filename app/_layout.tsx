// This MUST be the first import - provides crypto.getRandomValues polyfill
import 'react-native-get-random-values';

import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useConversationsStore, useProviderStore } from '../src/store';

export {
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

// Custom dark theme for MyLLM
const MyLLMDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#000000',
    card: '#1C1C1E',
    border: '#38383A',
    primary: '#0A84FF',
  },
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  const initializeProviders = useProviderStore((state) => state.initialize);
  const initializeConversations = useConversationsStore((state) => state.initialize);

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      // Initialize stores
      Promise.all([
        initializeProviders(),
        initializeConversations(),
      ]).then(() => {
        SplashScreen.hideAsync();
      });
    }
  }, [loaded, initializeProviders, initializeConversations]);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider value={MyLLMDarkTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="chat/[id]"
          options={{
            headerShown: true,
            headerStyle: { backgroundColor: '#1C1C1E' },
            headerTintColor: '#FFFFFF',
            title: 'Chat',
          }}
        />
        <Stack.Screen
          name="settings/provider/[id]"
          options={{
            presentation: 'modal',
            headerShown: true,
            headerStyle: { backgroundColor: '#1C1C1E' },
            headerTintColor: '#FFFFFF',
            title: 'Provider Settings',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}
