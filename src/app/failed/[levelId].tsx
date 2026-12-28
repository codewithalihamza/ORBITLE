import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useReplaceOnce } from '@/hooks/use-replace-once';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { getLevelById } from '@/game/data';
import { useRewardedOffer } from '@/game/hooks';
import { REWARDED_BONUS_COINS, rewardedExtraMovesAmount } from '@/services';
import { trackRewardedAdCompleted } from '@/services/analytics';
import { objectiveLabel } from '@/game/data/puzzle-config';
import { objectiveSummary } from '@/game/progression';
import { useProgressStore, useSessionStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function LevelFailedScreen() {
  const replace = useReplaceOnce();
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const resolvedLevelId = Array.isArray(levelId) ? levelId[0] : levelId;
  const level = resolvedLevelId ? getLevelById(resolvedLevelId) : undefined;
  const lastResult = useProgressStore((state) => state.lastResult);
  const failedAttempt = useSessionStore((state) => state.failedAttempt);
  const coins = useProgressStore((state) => state.coins);
  const result =
    lastResult && lastResult.levelId === resolvedLevelId && lastResult.status === 'failed'
      ? lastResult
      : null;
  const failedNow = Boolean(result);
  const movesOffer = useRewardedOffer('extra_moves');
  const coinsOffer = useRewardedOffer('bonus_coins');
  const [adMessage, setAdMessage] = useState<string | null>(null);
  const adsOffered = movesOffer.available || coinsOffer.available;

  const offerHint = (ready: boolean, noFill: boolean, available: boolean): string => {
    if (!available) {
      return 'Rewarded ads are unavailable on this device right now.';
    }
    if (noFill) {
      return 'No ad inventory at the moment. You can still retry the level.';
    }
    if (!ready) {
      return 'Preparing rewarded ad…';
    }
    return '';
  };

  const handleMovesReward = async () => {
    setAdMessage(null);
    const offer = await movesOffer.showOffer();
    if (offer.ok) {
      void trackRewardedAdCompleted('extra_moves');
      setAdMessage(`+${rewardedExtraMovesAmount()} moves granted. Pick up your chain.`);
      replace(`/play/${level?.id ?? resolvedLevelId}`);
      return;
    }
    if (offer.reason === 'dismissed') {
      setAdMessage('Ad closed before the reward finished.');
      return;
    }
    if (offer.reason === 'no_fill') {
      setAdMessage('No ad available right now. Try again soon or retry without a reward.');
      return;
    }
    if (offer.reason === 'already_claimed') {
      setAdMessage('That reward was already claimed for this attempt.');
      return;
    }
    setAdMessage('Could not show a rewarded ad. Gameplay still works without it.');
  };

  const handleCoinsReward = async () => {
    setAdMessage(null);
    const offer = await coinsOffer.showOffer();
    if (offer.ok) {
      void trackRewardedAdCompleted('bonus_coins');
      setAdMessage(`+${REWARDED_BONUS_COINS} coins added to your wallet.`);
      return;
    }
    if (offer.reason === 'dismissed') {
      setAdMessage('Ad closed before the reward finished.');
      return;
    }
    if (offer.reason === 'no_fill') {
      setAdMessage('No ad available for coins right now.');
      return;
    }
    if (offer.reason === 'already_claimed') {
      setAdMessage('Coin reward already collected for this attempt.');
      return;
    }
    setAdMessage('Could not show a rewarded ad right now.');
  };

  if (!level) {
    return (
      <Screen>
        <View style={styles.center}>
          <GameText variant="title" align="center">
            Level not found
          </GameText>
          <GameButton label="Back to levels" onPress={() => replace('/levels')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.center}>
          <GameText variant="caption" color={palette.coral} align="center">
            LEVEL {level.id} {failedNow ? 'FAILED' : 'RETRY'}
          </GameText>
          <GameText variant="title" align="center">
            {failedNow ? 'Almost there!' : level.name}
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            Try a longer chain or save a booster for a tricky spot.
          </GameText>
          <GameCard style={styles.card}>
            <GameText variant="body">{objectiveSummary(level)}</GameText>
            {failedAttempt && failedAttempt.levelId === resolvedLevelId
              ? failedAttempt.gameState.objectives.map((objective) => (
                  <GameText
                    key={objective.id}
                    variant="caption"
                    color={objective.progress >= objective.target ? palette.cyan : palette.gold}
                  >
                    {objectiveLabel(objective)} | {Math.min(objective.progress, objective.target)} /{' '}
                    {objective.target}
                  </GameText>
                ))
              : null}
            <GameText variant="subtitle">Score {result?.score ?? 0}</GameText>
            <GameText variant="body" color={palette.textMuted}>
              Moves left {result?.movesRemaining ?? level.maxMoves} · Limit {level.maxMoves}
            </GameText>
            <GameText variant="caption" color={palette.textMuted}>
              Wallet {coins} coins
            </GameText>
          </GameCard>
          {failedNow && adsOffered ? (
            <>
              <GameButton
                label={
                  movesOffer.busy
                    ? 'Opening rewarded ad…'
                    : `Watch ad · +${rewardedExtraMovesAmount()} moves`
                }
                size="lg"
                disabled={!movesOffer.available || movesOffer.busy}
                accessibilityLabel={`Watch rewarded advertisement for ${rewardedExtraMovesAmount()} extra moves`}
                onPress={handleMovesReward}
              />
              <GameText variant="caption" color={palette.textMuted} align="center">
                {offerHint(movesOffer.ready, movesOffer.noFill, movesOffer.available)}
              </GameText>
              <GameButton
                label={
                  coinsOffer.busy
                    ? 'Opening rewarded ad…'
                    : `Watch ad · +${REWARDED_BONUS_COINS} coins`
                }
                variant="gold"
                disabled={!coinsOffer.available || coinsOffer.busy}
                accessibilityLabel={`Watch rewarded advertisement for ${REWARDED_BONUS_COINS} bonus coins`}
                onPress={handleCoinsReward}
              />
            </>
          ) : null}
          {adMessage ? (
            <GameText variant="caption" color={palette.gold} align="center">
              {adMessage}
            </GameText>
          ) : null}
          <GameButton
            label="Try again"
            size="lg"
            variant="secondary"
            accessibilityLabel="Try level again"
            onPress={() => replace(`/play/${level.id}`)}
          />
          <GameButton label="Home" variant="ghost" onPress={() => replace('/')} />
          <GameButton label="Level select" variant="ghost" onPress={() => replace('/levels')} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
});
