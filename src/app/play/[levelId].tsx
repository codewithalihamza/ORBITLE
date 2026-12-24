import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { OrbitBoardCanvas } from '@/components/game/orbit-board';
import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { StarRow } from '@/components/ui/star-row';
import { useBoardSize, useGameSession } from '@/game/hooks';
import { useProgressStore, useSessionStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function PlayScreen() {
  const router = useRouter();
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const resolvedLevelId = Array.isArray(levelId) ? levelId[0] : levelId;
  const { level, unlocked } = useGameSession(resolvedLevelId);
  const boardSize = useBoardSize();
  const stars = useProgressStore((state) =>
    resolvedLevelId ? state.getStars(resolvedLevelId) : 0,
  );
  const phase = useSessionStore((state) => state.phase);

  if (!level) {
    return (
      <Screen>
        <View style={styles.center}>
          <GameText variant="title" align="center">
            Level not found
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            That orbit is not on the map.
          </GameText>
          <GameButton label="Back to map" onPress={() => router.replace('/levels')} />
        </View>
      </Screen>
    );
  }

  if (!unlocked) {
    return (
      <Screen>
        <View style={styles.center}>
          <GameText variant="title" align="center">
            {level.name} is locked
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            Clear the previous gate to open this orbit.
          </GameText>
          <GameButton label="Back to map" onPress={() => router.replace('/levels')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <GameButton
          label="Map"
          variant="ghost"
          style={styles.navButton}
          onPress={() => router.replace('/levels')}
        />
        <View style={styles.heading}>
          <GameText variant="caption" color={palette.cyan} align="center">
            LEVEL {level.id}
          </GameText>
          <GameText variant="subtitle" align="center">
            {level.name}
          </GameText>
        </View>
        <GameButton
          label="Home"
          variant="ghost"
          style={styles.navButton}
          onPress={() => router.replace('/')}
        />
      </View>

      <View style={styles.hud}>
        <GameText variant="caption" color={palette.textMuted}>
          Moves {level.moveBudget}
        </GameText>
        <StarRow stars={stars} />
        <GameText variant="caption" color={palette.textMuted}>
          Par {level.parMoves}
        </GameText>
      </View>

      <OrbitBoardCanvas size={boardSize} ringCount={level.ringCount} />

      <View style={styles.footer}>
        <GameText variant="body" color={palette.textMuted} align="center">
          {phase === 'ready'
            ? 'Inspect the rings, then return to the map when you are ready.'
            : 'Preparing orbit…'}
        </GameText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  navButton: {
    minHeight: 40,
    paddingHorizontal: spacing.sm,
  },
  heading: {
    flex: 1,
  },
  hud: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footer: {
    marginTop: 'auto',
    paddingBottom: spacing.sm,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
});
