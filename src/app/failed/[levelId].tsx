import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { getLevelById } from '@/game/data';
import { objectiveSummary } from '@/game/progression';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function LevelFailedScreen() {
  const router = useRouter();
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const resolvedLevelId = Array.isArray(levelId) ? levelId[0] : levelId;
  const level = resolvedLevelId ? getLevelById(resolvedLevelId) : undefined;
  const lastResult = useProgressStore((state) => state.lastResult);
  const result =
    lastResult && lastResult.levelId === resolvedLevelId && lastResult.status === 'failed'
      ? lastResult
      : null;
  const failedNow = Boolean(result);

  if (!level) {
    return (
      <Screen>
        <View style={styles.center}>
          <GameText variant="title" align="center">
            Level not found
          </GameText>
          <GameButton label="Back to levels" onPress={() => router.replace('/levels')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.center}>
        <GameText variant="caption" color={palette.coral} align="center">
          LEVEL {level.id} {failedNow ? 'FAILED' : 'RETRY'}
        </GameText>
        <GameText variant="title" align="center">
          {failedNow ? 'Energy faded' : level.name}
        </GameText>
        <GameText variant="body" color={palette.textMuted} align="center">
          {level.name} still needs a cleaner chain. Retry the same layout.
        </GameText>
        <GameCard style={styles.card}>
          <GameText variant="body">{objectiveSummary(level)}</GameText>
          <GameText variant="subtitle">Score {result?.score ?? 0}</GameText>
          <GameText variant="body" color={palette.textMuted}>
            Moves left {result?.movesRemaining ?? level.maxMoves} · Limit {level.maxMoves}
          </GameText>
        </GameCard>
        <GameButton
          label="Try again"
          size="lg"
          accessibilityLabel="Try level again"
          onPress={() => router.replace(`/play/${level.id}`)}
        />
        <GameButton
          label="Level select"
          variant="ghost"
          onPress={() => router.replace('/levels')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
});
