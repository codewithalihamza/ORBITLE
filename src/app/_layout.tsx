import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppBanner } from '../components/ads/app-banner';
import { AppErrorBoundary } from '@/components/ui/error-boundary';
import { useAdsBootstrap } from '@/game/hooks/use-ads-bootstrap';
import { useAnalyticsBootstrap } from '@/game/hooks/use-analytics-bootstrap';
import { useProgressStore, usePuzzleStore, useSettingsStore } from '@/store';
import { setAudioActive } from '@/services/audio-session';
import {
  preloadFeedback,
  releaseFeedback,
  silenceFeedback,
  syncFeedbackVolume,
} from '@/services/feedback';
import { releaseMusic, syncGameplayMusic } from '@/services/music';
import { palette } from '@/theme';

SplashScreen.preventAutoHideAsync();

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
  const pathname = usePathname();
  const currentPath = useRef(pathname);
  useEffect(() => {
    currentPath.current = pathname;
    void syncGameplayMusic(pathname.startsWith('/play/') && usePuzzleStore.getState().isPaused);
  }, [pathname]);
  useEffect(() => {
    setAudioActive(AppState.currentState === 'active');
    preloadFeedback();
    const sync = () => {
      const settings = useSettingsStore.getState();
      if (!settings.soundEnabled) silenceFeedback();
      syncFeedbackVolume();
      void syncGameplayMusic(
        currentPath.current.startsWith('/play/') && usePuzzleStore.getState().isPaused,
      );
    };
    sync();
    const unsubscribeSettings = useSettingsStore.subscribe(sync);
    const unsubscribePuzzle = usePuzzleStore.subscribe((next, previous) => {
      if (next.isPaused !== previous.isPaused) sync();
    });
    let autoPaused: string | undefined;
    const appState = AppState.addEventListener('change', (next) => {
      setAudioActive(next === 'active');
      if (next !== 'active') {
        const puzzle = usePuzzleStore.getState();
        if (
          currentPath.current.startsWith('/play/') &&
          !puzzle.isPaused &&
          puzzle.gameState?.status === 'playing'
        ) {
          autoPaused = puzzle.gameState.levelId;
          puzzle.setPaused(true);
        }
        silenceFeedback();
      } else if (autoPaused) {
        const puzzle = usePuzzleStore.getState();
        if (currentPath.current.startsWith('/play/') && puzzle.gameState?.levelId === autoPaused)
          puzzle.setPaused(false);
        autoPaused = undefined;
      }
      sync();
    });
    return () => {
      unsubscribeSettings();
      unsubscribePuzzle();
      appState.remove();
      releaseFeedback();
      releaseMusic();
    };
  }, []);
  useAdsBootstrap();
  useAnalyticsBootstrap();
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
    const markPuzzle = () => usePuzzleStore.getState().setHasHydrated(true);

    const unsubSettings = useSettingsStore.persist.onFinishHydration(markSettings);
    const unsubProgress = useProgressStore.persist.onFinishHydration(markProgress);
    const unsubPuzzle = usePuzzleStore.persist.onFinishHydration(markPuzzle);

    if (useSettingsStore.persist.hasHydrated()) {
      markSettings();
    }
    if (useProgressStore.persist.hasHydrated()) {
      markProgress();
    }
    if (usePuzzleStore.persist.hasHydrated()) {
      markPuzzle();
    }

    return () => {
      unsubSettings();
      unsubProgress();
      unsubPuzzle();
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
      <AppErrorBoundary>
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
          <AppBanner />
        </ThemeProvider>
      </AppErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.midnight,
  },
});
