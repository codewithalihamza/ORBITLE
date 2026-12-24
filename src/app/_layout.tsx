import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useAdsBootstrap } from '@/game/hooks';
import { useProgressStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({
  duration: 400,
  fade: true,
});

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.midnight,
    card: palette.deep,
    text: palette.text,
    border: palette.line,
    primary: palette.cyan,
  },
};

export default function RootLayout() {
  useAdsBootstrap();
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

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

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: reducedMotion ? 'fade' : 'slide_from_right',
            animationDuration: reducedMotion ? 200 : 280,
            contentStyle: { backgroundColor: palette.midnight },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="levels" />
          <Stack.Screen name="play/[levelId]" />
          <Stack.Screen name="complete/[levelId]" />
          <Stack.Screen name="failed/[levelId]" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="how-to-play" />
          <Stack.Screen name="daily" />
          <Stack.Screen name="shop" />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.midnight,
  },
});
