import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CoinRewardAnimation } from '@/components/effects/coin-reward-animation';
import { VictoryParticles } from '@/components/effects/victory-particles';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { StarRow } from '@/components/ui/star-row';
import { getLevelById, getNextLevelId } from '@/game/data';
import { objectiveSummary } from '@/game/progression';
import { maybeShowInterstitial } from '@/services';
import { useProgressStore, useSettingsStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function LevelCompleteScreen() {
  const router = useRouter();
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const resolvedLevelId = Array.isArray(levelId) ? levelId[0] : levelId;
  const level = resolvedLevelId ? getLevelById(resolvedLevelId) : undefined;
  const lastResult = useProgressStore((state) => state.lastResult);
  const stars = useProgressStore((state) =>
    resolvedLevelId ? state.getStars(resolvedLevelId) : 0,
  );
  const bestScore = useProgressStore((state) =>
    resolvedLevelId ? state.getScore(resolvedLevelId) : 0,
  );
  const coins = useProgressStore((state) => state.coins);
  const result =
    lastResult && lastResult.levelId === resolvedLevelId && lastResult.status === 'completed'
      ? lastResult
      : null;
  const nextLevelId = resolvedLevelId ? getNextLevelId(resolvedLevelId) : undefined;
  const cleared = Boolean(result) || stars > 0;
  const showCoinBurst = Boolean(result?.firstClear && result.coinsAwarded > 0);

  const leaveWithOptionalInterstitial = async (href: Href) => {
    await maybeShowInterstitial('level_complete');
    router.replace(href);
  };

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

  if (!cleared) {
    return (
      <Screen>
        <View style={styles.center}>
          <GameText variant="title" align="center">
            {level.name} is still open
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            Clear the objective to collect stars and coins.
          </GameText>
          <GameButton label="Play level" onPress={() => router.replace(`/play/${level.id}`)} />
          <GameButton
            label="Level select"
            variant="ghost"
            onPress={() => router.replace('/levels')}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <VictoryParticles active={cleared} reducedMotion={reducedMotion} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.center}>
          <GameText variant="caption" color={palette.gold} align="center">
            LEVEL {level.id} CLEARED
          </GameText>
          <GameText variant="title" align="center">
            {level.name}
          </GameText>
          <StarRow stars={result?.stars ?? stars} />
          <GameCard style={styles.card}>
            <GameText variant="body" color={palette.textMuted}>
              {objectiveSummary(level)}
            </GameText>
            <GameText variant="subtitle">Score {result?.score ?? bestScore}</GameText>
            <GameText variant="body" color={palette.textMuted}>
              High score {bestScore}
              {result ? ` · ${result.movesRemaining} moves to spare` : ''}
            </GameText>
            {showCoinBurst ? (
              <CoinRewardAnimation amount={result?.coinsAwarded ?? 0} active />
            ) : (
              <View accessibilityLabel="Coin reward already collected">
                <GameText variant="hud" color={palette.yellow}>
                  {result?.firstClear
                    ? `+${result.coinsAwarded} coins`
                    : result
                      ? 'Replay clear · coins already collected'
                      : `${level.rewardCoins} coin reward already saved`}
                </GameText>
              </View>
            )}
            <GameText variant="caption" color={palette.textMuted}>
              Wallet {coins} coins
            </GameText>
          </GameCard>
          {nextLevelId ? (
            <GameButton
              label="Next level"
              size="lg"
              accessibilityLabel="Play next level"
              onPress={() => void leaveWithOptionalInterstitial(`/play/${nextLevelId}`)}
            />
          ) : (
            <GameText variant="body" color={palette.cyan} align="center">
              You cleared every orbit in the campaign.
            </GameText>
          )}
          <GameButton
            label="Replay"
            variant="secondary"
            accessibilityLabel="Replay level"
            onPress={() => void leaveWithOptionalInterstitial(`/play/${level.id}`)}
          />
          <GameButton
            label="Level select"
            variant="ghost"
            accessibilityLabel="Open level select"
            onPress={() => void leaveWithOptionalInterstitial('/levels')}
          />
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
    zIndex: 1,
  },
  card: {
    gap: spacing.sm,
  },
});
