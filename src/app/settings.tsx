import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { VolumeControl } from '@/components/ui/volume-control';
import { SettingsToggle } from '@/components/ui/settings-toggle';
import { goBackOrHome } from '@/game/navigation';
import { useProgressStore, usePuzzleStore, useSettingsStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const musicVolume = useSettingsStore((state) => state.musicVolume);
  const soundVolume = useSettingsStore((state) => state.soundVolume);
  const setMusicVolume = useSettingsStore((state) => state.setMusicVolume);
  const setSoundVolume = useSettingsStore((state) => state.setSoundVolume);
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const setSoundEnabled = useSettingsStore((state) => state.setSoundEnabled);
  const setMusicEnabled = useSettingsStore((state) => state.setMusicEnabled);
  const setHapticsEnabled = useSettingsStore((state) => state.setHapticsEnabled);
  const setReducedMotion = useSettingsStore((state) => state.setReducedMotion);
  const resetProgress = useProgressStore((state) => state.resetProgress);

  const confirmReset = () => {
    Alert.alert(
      'Reset progress?',
      'Stars, coins, boosters, themes, and unlocked levels will return to the first orbit.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            usePuzzleStore.getState().endPuzzle();
            resetProgress();
            router.replace('/');
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <GameButton
            label="Back"
            variant="ghost"
            style={styles.back}
            onPress={() => goBackOrHome(router)}
          />
          <GameText variant="title">Settings</GameText>
          <GameText variant="body" color={palette.textMuted}>
            Preferences stay on this device.
          </GameText>
        </View>

        <View style={styles.list}>
          <SettingsToggle
            label="Sound effects"
            description="Orb taps, chains, combos, boosters, and results."
            value={soundEnabled}
            onValueChange={(value) => {
              setSoundEnabled(value);
            }}
          />
          <SettingsToggle
            label="Background music"
            description="Looping space ambience during gameplay."
            value={musicEnabled}
            onValueChange={(value) => {
              setMusicEnabled(value);
            }}
          />
          <SettingsToggle
            label="Vibration"
            description="Use haptic feedback on supported devices."
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
          />
          <SettingsToggle
            label="Reduced motion"
            description="Shorter transitions, fewer particles, and calmer orb motion."
            value={reducedMotion}
            onValueChange={setReducedMotion}
          />
        </View>

        <VolumeControl label="Music volume" value={musicVolume} onChange={setMusicVolume} />
        <VolumeControl label="Effects volume" value={soundVolume} onChange={setSoundVolume} />
        <GameButton
          label="How to play"
          variant="secondary"
          onPress={() => router.push('/how-to-play')}
        />
        <GameText variant="caption" color={palette.textMuted} align="center">
          ORBITLE | {Constants.expoConfig?.version ?? '1.0.0'}
        </GameText>
        <View style={styles.footer}>
          <GameButton label="Reset progress" variant="secondary" onPress={confirmReset} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  header: {
    gap: spacing.xs,
    paddingBottom: spacing.lg,
  },
  back: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 0,
  },
  list: {
    gap: spacing.sm,
  },
  footer: {
    marginTop: 'auto',
    paddingBottom: spacing.sm,
  },
});
