import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { SettingsToggle } from '@/components/ui/settings-toggle';
import { useProgressStore, useSettingsStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const setSoundEnabled = useSettingsStore((state) => state.setSoundEnabled);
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
          onPress: () => resetProgress(),
        },
      ],
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <GameButton
          label="Back"
          variant="ghost"
          style={styles.back}
          onPress={() => router.back()}
        />
        <GameText variant="title">Settings</GameText>
        <GameText variant="body" color={palette.textMuted}>
          Preferences stay on this device.
        </GameText>
      </View>

      <View style={styles.list}>
        <SettingsToggle
          label="Sound"
          description="Play match, booster, reward, and fail effects."
          value={soundEnabled}
          onValueChange={setSoundEnabled}
        />
        <SettingsToggle
          label="Vibration"
          description="Use haptic feedback on supported devices."
          value={hapticsEnabled}
          onValueChange={setHapticsEnabled}
        />
        <SettingsToggle
          label="Reduced motion"
          description="Tone down button motion and later board effects."
          value={reducedMotion}
          onValueChange={setReducedMotion}
        />
      </View>

      <View style={styles.footer}>
        <GameButton label="Reset progress" variant="secondary" onPress={confirmReset} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
