import { HeartMeter } from '@/components/game/mission';
import { lives } from '@/game/rewards';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ObjectiveMeter } from '@/components/game/objective-meter';
import { MoveFeedback } from '@/components/game/move-feedback';
import { BoosterBar } from '@/components/game/booster-bar';
import { PuzzleBoardCanvas } from '@/components/game/puzzle-board';
import { MusicToggle } from '@/components/ui/music-toggle';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { HudChip } from '@/components/ui/hud-chip';
import { Screen } from '@/components/ui/screen';
import { BOOSTERS, isTargetingBooster, type BoosterId } from '@/game/boosters';
import { objectiveLabel } from '@/game/data/puzzle-config';
import { cloneGameState } from '@/game/engine/session';
import { useBoardSize, useGameSession, useGameplayAudio, useStoresHydrated } from '@/game/hooks';
import { getOrbTheme } from '@/game/themes';
import { playFeedback } from '@/services';
import { trackLevelCompleted, trackLevelFailed } from '@/services/analytics';
import { starsForClear } from '@/game/progression';
import { useProgressStore, usePuzzleStore, useSelectionStore, useSessionStore } from '@/store';
import { usePressGuard } from '@/hooks/use-press-guard';
import { palette, radii, spacing } from '@/theme';

function invalidCopy(reason: string | null): string | null {
  if (!reason) {
    return null;
  }
  if (reason === 'tooShort') {
    return 'Connect at least three matching orbs.';
  }
  if (reason === 'lockedCell') {
    return 'Locked orbs stay put until a nearby chain frees them.';
  }
  if (reason === 'obstacleCell') {
    return 'Obstacle cells cannot join a chain.';
  }
  if (reason === 'invalidTarget') {
    return 'That orb cannot take this booster.';
  }
  if (reason === 'alreadyRainbow') {
    return 'That orb is already a rainbow orb.';
  }
  return 'That chain cannot be played. Try a different path.';
}

export default function PlayScreen() {
  const router = useRouter();
  const { levelId, mode, booster } = useLocalSearchParams<{
    levelId: string;
    mode?: string;
    booster?: string;
  }>();
  const resolvedLevelId = Array.isArray(levelId) ? levelId[0] : levelId;
  const resolvedMode = Array.isArray(mode) ? mode[0] : mode;
  const isDailyChallenge = resolvedMode === 'daily';
  const hydrated = useStoresHydrated();
  const selectedThemeId = useProgressStore((state) => state.selectedThemeId);
  const { tones } = getOrbTheme(selectedThemeId);
  const rewards = useProgressStore((s) => s.rewards);
  const [focused, setFocused] = useState(true);
  const { level, unlocked } = useGameSession(resolvedLevelId, isDailyChallenge, booster);
  const maxBoardSize = useBoardSize();
  const [boardArea, setBoardArea] = useState<{ width: number; height: number } | null>(null);
  const boardSize = boardArea
    ? Math.max(1, Math.min(maxBoardSize, boardArea.width, boardArea.height))
    : maxBoardSize;
  const endPuzzle = usePuzzleStore((state) => state.endPuzzle);
  const gameState = usePuzzleStore((state) => state.gameState);
  const isResolvingMove = usePuzzleStore((state) => state.isResolvingMove);
  const isPaused = usePuzzleStore((state) => state.isPaused);
  const setPaused = usePuzzleStore((state) => state.setPaused);
  const resetPuzzle = usePuzzleStore((state) => state.resetPuzzle);
  const lastInvalidReason = usePuzzleStore((state) => state.lastInvalidReason);
  const targetingBooster = usePuzzleStore((state) => state.targetingBooster);
  const setTargetingBooster = usePuzzleStore((state) => state.setTargetingBooster);
  const applyExtraMovesBooster = usePuzzleStore((state) => state.applyExtraMovesBooster);
  const recordLevelResult = useProgressStore((state) => state.recordLevelResult);
  const recordLevelFailure = useProgressStore((state) => state.recordLevelFailure);
  const completeDailyPuzzle = useProgressStore((state) => state.completeDailyPuzzle);
  const boosters = useProgressStore((state) => state.boosters);
  const coins = useProgressStore((state) => state.coins);
  const dailyChallenge = useSessionStore((state) => state.isDailyChallenge);
  const captureFailedAttempt = useSessionStore((state) => state.captureFailedAttempt);
  const recordedResult = useRef(false);
  const pauseGame = usePressGuard(() => setPaused(true));
  useGameplayAudio();

  useEffect(() => {
    recordedResult.current = false;
  }, [resolvedLevelId]);

  useEffect(() => {
    if (!level || !gameState || level.id !== gameState.levelId || recordedResult.current) {
      return;
    }

    if (gameState.status === 'completed') {
      const stars = starsForClear(gameState.movesRemaining, level.parMoves);
      recordLevelResult({
        levelId: level.id,
        stars,
        score: gameState.score + gameState.movesRemaining * 50,
        movesRemaining: gameState.movesRemaining,
      });
      if (dailyChallenge) {
        completeDailyPuzzle();
      }
      recordedResult.current = true;
      void trackLevelCompleted({
        levelId: level.id,
        stars,
        isDailyChallenge: dailyChallenge,
      });
      return;
    }

    if (gameState.status === 'failed') {
      captureFailedAttempt({
        levelId: level.id,
        gameState: cloneGameState(gameState),
      });
      recordLevelFailure({
        levelId: level.id,
        score: gameState.score,
        movesRemaining: gameState.movesRemaining,
      });
      recordedResult.current = true;
      void trackLevelFailed({
        levelId: level.id,
        isDailyChallenge: dailyChallenge,
      });
    }
  }, [
    captureFailedAttempt,
    completeDailyPuzzle,
    dailyChallenge,
    gameState,
    level,
    recordLevelFailure,
    recordLevelResult,
  ]);

  useEffect(() => {
    if (
      !focused ||
      !level ||
      !gameState ||
      !recordedResult.current ||
      isPaused ||
      isResolvingMove ||
      gameState.status === 'playing'
    )
      return;
    const completed = gameState.status === 'completed';
    playFeedback(completed ? 'levelComplete' : 'failure');
    endPuzzle();
    router.replace(completed ? `/complete/${level.id}` : `/failed/${level.id}`);
  }, [endPuzzle, focused, gameState, isPaused, isResolvingMove, level, router]);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        setPaused(!usePuzzleStore.getState().isPaused);
        return true;
      });
      return () => {
        subscription.remove();
        setFocused(false);
        if (usePuzzleStore.getState().gameState?.status === 'playing') setPaused(true);
      };
    }, [setPaused]),
  );

  const handleBoosterPress = (id: BoosterId) => {
    if (!gameState || gameState.status !== 'playing' || isPaused || isResolvingMove) {
      playFeedback('invalid');
      return;
    }
    if ((boosters[id] ?? 0) <= 0) {
      router.push('/shop');
      return;
    }
    if (id === 'extraMoves' || id === 'shuffle') {
      const result = applyExtraMovesBooster(id);
      if (result?.accepted) {
        playFeedback('booster');
        return;
      }
      playFeedback('invalid');
      return;
    }
    if (isTargetingBooster(id)) {
      setTargetingBooster(targetingBooster === id ? null : id);
      playFeedback('tap');
    }
  };

  if (!hydrated) {
    return (
      <Screen>
        <View style={styles.center}>
          <GameText variant="title" align="center">
            Restoring orbit
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            Loading your saved board and progress.
          </GameText>
        </View>
      </Screen>
    );
  }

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
          <GameButton label="Back to levels" onPress={() => router.replace('/levels')} />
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
            Clear the previous orbit to open this level.
          </GameText>
          <GameButton label="Back to levels" onPress={() => router.replace('/levels')} />
        </View>
      </Screen>
    );
  }

  if (!gameState || gameState.levelId !== level.id)
    return (
      <Screen>
        <View style={styles.center} />
      </Screen>
    );
  if (!lives(rewards) && gameState.status === 'playing')
    return (
      <Screen>
        <View style={styles.center}>
          <HeartMeter />
          <GameButton label="Refill hearts" onPress={() => router.push('/shop')} />
          <GameButton variant="ghost" label="World map" onPress={() => router.replace('/levels')} />
        </View>
      </Screen>
    );
  const objectives = gameState?.objectives ?? [];
  const hint = invalidCopy(lastInvalidReason);

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={styles.headerSide}>
          <HudChip label="Level" value={level.id} accessibilityLabel={`Level ${level.id}`} />
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pause level"
            onPress={pauseGame}
            style={styles.pauseControl}
          >
            <View style={styles.pauseBar} />
            <View style={styles.pauseBar} />
          </Pressable>
          <MusicToggle compact />
        </View>
        <View style={[styles.headerSide, styles.headerSideRight]}>
          <HudChip
            label="Score"
            value={String(gameState?.score ?? 0)}
            accessibilityLabel={`Score ${gameState?.score ?? 0}`}
          />
        </View>
      </View>

      <GameCard style={styles.objectiveCard} contentStyle={styles.objectiveCardContent}>
        <GameText variant="caption" color={palette.cyan}>
          {level.difficulty.toUpperCase()} · {level.colors.length} colors
        </GameText>
        {objectives.map((objective) => {
          const tone =
            objective.kind === 'collectColor' && objective.color
              ? tones[objective.color]
              : undefined;
          const ratio = Math.min(
            1,
            objective.target > 0 ? objective.progress / objective.target : 0,
          );
          return (
            <View key={objective.id} style={styles.objectiveBlock}>
              <View style={styles.objectiveLabelRow}>
                {tone && (
                  <View
                    style={[
                      styles.objectiveOrb,
                      { backgroundColor: tone.mid, borderColor: tone.core },
                    ]}
                  />
                )}
                <GameText variant="caption" style={styles.objectiveLabel}>
                  {objectiveLabel(objective)}
                </GameText>
                <GameText variant="caption" color={palette.textMuted}>
                  {objective.progress} / {objective.target}
                </GameText>
              </View>
              <ObjectiveMeter ratio={ratio} />
            </View>
          );
        })}
        {level.tutorialHint ? (
          <GameText variant="caption" color={palette.gold}>
            {level.tutorialHint}
          </GameText>
        ) : null}
      </GameCard>

      <View
        style={styles.boardWrap}
        onLayout={({ nativeEvent: { layout } }) => {
          setBoardArea((current) =>
            current?.width === layout.width && current.height === layout.height
              ? current
              : { width: layout.width, height: layout.height },
          );
        }}
      >
        <PuzzleBoardCanvas size={boardSize} />
        <MoveFeedback />
      </View>

      <View style={styles.statusLine}>
        {targetingBooster ? (
          <GameText variant="caption" color={palette.gold} align="center">
            Tap one unlocked orb to use {BOOSTERS[targetingBooster].name}.
          </GameText>
        ) : hint ? (
          <GameText variant="caption" color={palette.coral} align="center">
            {hint}
          </GameText>
        ) : null}
        <SelectionStatus visible={!targetingBooster && !hint} />
      </View>

      <View style={styles.boosterWrap}>
        <BoosterBar
          counts={boosters}
          targeting={targetingBooster}
          disabled={!gameState || gameState.status !== 'playing' || isPaused || isResolvingMove}
          onPress={handleBoosterPress}
        />
      </View>

      <View style={styles.footerRow}>
        <View accessibilityLiveRegion="polite">
          <GameText
            variant="caption"
            color={(gameState?.movesRemaining ?? 99) <= 3 ? palette.coral : palette.textMuted}
          >
            {(gameState?.movesRemaining ?? 99) <= 3 ? 'LAST MOVES' : 'MOVES LEFT'}
          </GameText>
          <GameText
            variant="subtitle"
            color={(gameState?.movesRemaining ?? 99) <= 3 ? palette.coral : palette.text}
          >
            {gameState?.movesRemaining ?? level.maxMoves}
          </GameText>
        </View>
        <HudChip label="Coins" value={String(coins)} />
      </View>

      <Modal
        visible={isPaused && focused}
        transparent
        animationType="fade"
        onRequestClose={() => setPaused(false)}
      >
        <View style={styles.overlay} accessibilityViewIsModal importantForAccessibility="yes">
          <ScrollView
            style={{ width: '100%' }}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              paddingVertical: spacing.xl,
            }}
          >
            <GameCard style={styles.modalCard}>
              <GameText variant="subtitle" align="center">
                Paused
              </GameText>
              <GameText variant="body" color={palette.textMuted} align="center">
                Take a breath, then pick up the chain where you left off.
              </GameText>
              <GameButton
                label="Resume"
                accessibilityLabel="Resume level"
                onPress={() => setPaused(false)}
              />
              <GameButton
                label="Restart level"
                variant="secondary"
                onPress={() => {
                  recordedResult.current = false;
                  resetPuzzle();
                }}
              />
              <GameButton
                label="Settings"
                variant="secondary"
                onPress={() => router.push('/settings')}
              />
              <GameButton label="Home" variant="ghost" onPress={() => router.replace('/')} />
              <GameButton
                label="Level select"
                variant="ghost"
                onPress={() => router.replace('/levels')}
              />
            </GameCard>
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}

function SelectionStatus({ visible }: { visible: boolean }) {
  const count = useSelectionStore((state) => state.connection.cells.length);
  if (!visible || count === 0) {
    return null;
  }
  return (
    <GameText variant="caption" color={palette.cyan} align="center">
      {count} linked · {count >= 3 ? 'release to clear' : 'keep connecting'}
    </GameText>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  headerSide: {
    flex: 1,
  },
  headerSideRight: {
    alignItems: 'flex-end',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pauseControl: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pauseBar: {
    width: 4,
    height: 16,
    borderRadius: radii.pill,
    backgroundColor: palette.cyan,
  },
  objectiveCard: {
    marginBottom: spacing.sm,
  },
  objectiveCardContent: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  objectiveBlock: {
    gap: 3,
  },
  objectiveLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  objectiveLabel: {
    flex: 1,
  },
  objectiveOrb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  progressTrack: {
    height: 6,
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
    minHeight: 0,
  },
  statusLine: { height: 44, justifyContent: 'center' },
  boosterWrap: {
    marginTop: spacing.xs,
    zIndex: 2,
  },
  footerRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  overlay: {
    flex: 1,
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
