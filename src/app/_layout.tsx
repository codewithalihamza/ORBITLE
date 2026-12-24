import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useProgressStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';

SplashScreen.setOptions({
  duration: 400,
  fade: true,
});

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.void,
    card: palette.deep,
    text: palette.text,
    border: palette.line,
    primary: palette.cyan,
  },
};

export default function RootLayout() {
  useEffect(() => {
    const markSettings = () => useSettingsStore.getState().setHasHydrated(true);
    const markProgress = () => useProgressStore.getState().setHasHydrated(true);

    const unsubSettings = useSettingsStore.persist.onFinishHydration(markSettings);
    const unsubProgress = useProgressStore.persist.onFinishHydration(markProgress);

    if (useSettingsStore.persist.hasHydrated()) {
      markSettings();
    }
    if (useProgressStore.persist.hasHydrated()) {
      markProgress();
    }

    return () => {
      unsubSettings();
      unsubProgress();
    };
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: palette.void },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="levels" />
          <Stack.Screen name="play/[levelId]" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="how-to-play" />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.void,
  },
});
