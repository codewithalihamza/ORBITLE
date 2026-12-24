import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { OrbitPreview } from '@/components/game/orbit-preview';
import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { FIRST_LEVEL_ID, LEVELS } from '@/game/data';
import { useStoresHydrated } from '@/game/hooks';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const { width, height } = useWindowDimensions();
  const lastPlayedLevelId = useProgressStore((state) => state.lastPlayedLevelId);
  const highestUnlocked = useProgressStore((state) => state.highestUnlocked);
  const continueLevelId = lastPlayedLevelId ?? FIRST_LEVEL_ID;
  const previewSize = Math.max(180, Math.min(width - spacing.lg * 2, height * 0.32, 240));

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.hero}>
          <GameText variant="caption" color={palette.cyan} align="center">
            CASUAL ORBIT PUZZLE
          </GameText>
          <GameText variant="display" align="center">
            ORBITLE
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            Rotate colorful rings, line up the orbs, and open the next gate.
          </GameText>
        </View>

        <OrbitPreview size={previewSize} />

        <View style={styles.actions}>
          <GameButton
            label={hydrated ? 'Continue' : 'Loading progress…'}
            disabled={!hydrated}
            onPress={() => router.push(`/play/${continueLevelId}`)}
          />
          <GameButton
            label="Level map"
            variant="secondary"
            onPress={() => router.push('/levels')}
          />
          <View style={styles.row}>
            <GameButton
              label="How to play"
              variant="ghost"
              style={styles.flex}
              onPress={() => router.push('/how-to-play')}
            />
            <GameButton
              label="Settings"
              variant="ghost"
              style={styles.flex}
              onPress={() => router.push('/settings')}
            />
          </View>
          <GameText variant="caption" color={palette.textMuted} align="center">
            {hydrated
              ? `${highestUnlocked} of ${LEVELS.length} levels unlocked`
              : 'Restoring saved progress'}
          </GameText>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  hero: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
