import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PuzzleBoardCanvas } from '@/components/game/puzzle-board';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { HudChip } from '@/components/ui/hud-chip';
import { Screen } from '@/components/ui/screen';
import { StarRow } from '@/components/ui/star-row';
import { objectiveLabel } from '@/game/data/puzzle-config';
import { useBoardSize, useGameSession } from '@/game/hooks';
import { useProgressStore, usePuzzleStore } from '@/store';
import { palette, radii, spacing } from '@/theme';

function starsFromMoves(movesRemaining: number, parMoves: number): number {
  if (movesRemaining >= parMoves + 2) {
    return 3;
  }
  if (movesRemaining >= parMoves) {
    return 2;
  }
  return 1;
}

export default function PlayScreen() {
  const router = useRouter();
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const resolvedLevelId = Array.isArray(levelId) ? levelId[0] : levelId;
  const { level, unlocked } = useGameSession(resolvedLevelId);
  const boardSize = useBoardSize();
  const gameState = usePuzzleStore((state) => state.gameState);
  const isPaused = usePuzzleStore((state) => state.isPaused);
  const setPaused = usePuzzleStore((state) => state.setPaused);
  const resetPuzzle = usePuzzleStore((state) => state.resetPuzzle);
  const lastInvalidReason = usePuzzleStore((state) => state.lastInvalidReason);
  const recordLevelResult = useProgressStore((state) => state.recordLevelResult);
  const recordedResult = useRef(false);

  const objective = gameState?.objectives[0];
  const objectiveProgress = objective?.progress ?? 0;
  const objectiveTarget = objective?.target ?? 1;
  const progressRatio = Math.min(1, objectiveTarget > 0 ? objectiveProgress / objectiveTarget : 0);

  useEffect(() => {
    recordedResult.current = false;
  }, [resolvedLevelId]);

  useEffect(() => {
    if (!level || !gameState || gameState.status !== 'completed' || recordedResult.current) {
      return;
    }
    const stars = starsFromMoves(gameState.movesRemaining, level.parMoves);
    recordLevelResult(level.id, stars);
    recordedResult.current = true;
  }, [gameState, level, recordLevelResult]);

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

  const status = gameState?.status ?? 'playing';
  const showEndCard = status === 'completed' || status === 'failed';
  const stars =
    status === 'completed' && gameState
      ? starsFromMoves(gameState.movesRemaining, level.parMoves)
      : 0;

  return (
    <Screen>
      <View style={styles.headerRow}>
        <HudChip label="Level" value={level.id} />
        <HudChip label="Score" value={String(gameState?.score ?? 0)} />
        <GameButton
          label="Pause"
          variant="ghost"
          size="sm"
          style={styles.pauseButton}
          onPress={() => setPaused(true)}
        />
      </View>

      <GameCard style={styles.objectiveCard}>
        <View style={styles.objectiveCopy}>
          <GameText variant="caption" color={palette.cyan}>
            Objective
          </GameText>
          <GameText variant="body">
            {objective ? objectiveLabel(objective) : 'Link energy orbs'}
          </GameText>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]} />
        </View>
        <GameText variant="caption" color={palette.textMuted}>
          {objectiveProgress} / {objectiveTarget}
        </GameText>
      </GameCard>

      <View style={styles.boardWrap}>
        <PuzzleBoardCanvas size={boardSize} />
      </View>

      {lastInvalidReason ? (
        <GameText variant="caption" color={palette.coral} align="center">
          {lastInvalidReason === 'tooShort'
            ? 'Connect at least three matching orbs.'
            : 'That chain cannot be played. Try a different path.'}
        </GameText>
      ) : null}

      <View style={styles.footerRow}>
        <HudChip label="Moves left" value={String(gameState?.movesRemaining ?? level.moveBudget)} />
        <View style={styles.boosters}>
          <Pressable style={styles.booster} disabled>
            <GameText variant="caption" color={palette.textMuted}>
              Pulse
            </GameText>
          </Pressable>
          <Pressable style={styles.booster} disabled>
            <GameText variant="caption" color={palette.textMuted}>
              Prism
            </GameText>
          </Pressable>
        </View>
      </View>

      {isPaused ? (
        <View style={styles.overlay}>
          <GameCard style={styles.modalCard}>
            <GameText variant="subtitle" align="center">
              Paused
            </GameText>
            <GameText variant="body" color={palette.textMuted} align="center">
              Take a breath, then pick up the chain where you left off.
            </GameText>
            <GameButton label="Resume" onPress={() => setPaused(false)} />
            <GameButton label="Restart level" variant="secondary" onPress={() => resetPuzzle()} />
            <GameButton
              label="Back to map"
              variant="ghost"
              onPress={() => router.replace('/levels')}
            />
          </GameCard>
        </View>
      ) : null}

      {showEndCard ? (
        <View style={styles.overlay}>
          <GameCard style={styles.modalCard}>
            <GameText variant="subtitle" align="center">
              {status === 'completed' ? 'Orbit cleared' : 'Energy faded'}
            </GameText>
            <GameText variant="body" color={palette.textMuted} align="center">
              {status === 'completed'
                ? `You scored ${gameState?.score ?? 0} with ${gameState?.movesRemaining ?? 0} moves to spare.`
                : 'No more moves left. Retry and find a longer chain.'}
            </GameText>
            {status === 'completed' ? <StarRow stars={stars} /> : null}
            {status === 'completed' ? (
              <GameButton
                label="Next level"
                onPress={() => {
                  const next = String(Number(level.id) + 1);
                  router.replace(`/play/${next}`);
                }}
              />
            ) : null}
            <GameButton
              label={status === 'completed' ? 'Replay' : 'Try again'}
              variant="secondary"
              onPress={() => resetPuzzle()}
            />
            <GameButton
              label="Back to map"
              variant="ghost"
              onPress={() => router.replace('/levels')}
            />
          </GameCard>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  pauseButton: {
    minHeight: 48,
    paddingHorizontal: spacing.sm,
  },
  objectiveCard: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  objectiveCopy: {
    gap: spacing.xs,
  },
  progressTrack: {
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: palette.cyan,
  },
  boardWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  footerRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  boosters: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  booster: {
    minWidth: 72,
    minHeight: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    opacity: 0.5,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: palette.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    gap: spacing.md,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
});
