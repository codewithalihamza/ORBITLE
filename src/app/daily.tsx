import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedOrb } from '@/components/art/animated-orb';
import { CoinMark } from '@/components/art/coin-mark';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { getLevelById } from '@/game/data';
import { DAILY_REWARD_COINS, getDailyLevelId, getLocalDateKey } from '@/game/daily';
import { goBackOrHome } from '@/game/navigation';
import { useStoresHydrated } from '@/game/hooks';
import { playFeedback } from '@/services';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function DailyChallengeScreen() {
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const highestUnlocked = useProgressStore((state) => state.highestUnlocked);
  const lastPuzzleClaimDate = useProgressStore((state) => state.lastPuzzleClaimDate);
  const lastPuzzleCompleteDate = useProgressStore((state) => state.lastPuzzleCompleteDate);
  const getDailyPuzzleStatus = useProgressStore((state) => state.getDailyPuzzleStatus);
  const completeDailyPuzzle = useProgressStore((state) => state.completeDailyPuzzle);
  const touchDailyClock = useProgressStore((state) => state.touchDailyClock);
  const today = getLocalDateKey();
  const levelId = getDailyLevelId(highestUnlocked, today);
  const level = getLevelById(levelId);
  const claimed = lastPuzzleClaimDate === today;
  const completed = lastPuzzleCompleteDate === today;
  const status = hydrated ? getDailyPuzzleStatus() : null;

  useEffect(() => {
    if (hydrated) {
      touchDailyClock();
    }
  }, [hydrated, touchDailyClock]);

  const playDaily = () => {
    router.push(`/play/${levelId}?mode=daily`);
  };

  return (
    <Screen>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <AnimatedOrb size={64} tone="pink" delay={80} style={styles.orbLeft} />
        <AnimatedOrb size={52} tone="yellow" delay={240} style={styles.orbRight} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GameButton
          label="Back"
          variant="ghost"
          size="sm"
          style={styles.back}
          onPress={() => goBackOrHome(router)}
        />

        <View style={styles.hero}>
          <GameText variant="caption" color={palette.pink} align="center">
            DAILY ORBIT
          </GameText>
          <GameText variant="title" align="center">
            Daily Challenge
          </GameText>
          <GameText variant="body" color={palette.textMuted} align="center">
            Clear today&apos;s featured puzzle to collect the daily coin reward. Login gifts are
            claimed from the home vault.
          </GameText>
        </View>

        <GameCard>
          <GameText variant="caption" color={palette.cyan}>
            {today}
          </GameText>
          <GameText variant="subtitle">{level?.name ?? 'Unknown orbit'}</GameText>
          <GameText variant="body" color={palette.textMuted}>
            {level
              ? `${level.rows}×${level.cols} · ${level.maxMoves} moves · ${level.rewardCoins} first-clear coins`
              : 'The daily orbit is still forming.'}
          </GameText>
          <View style={styles.reward}>
            <CoinMark size={28} />
            <GameText variant="hud" color={palette.yellow}>
              {claimed ? 'Reward collected' : `+${DAILY_REWARD_COINS} coins`}
            </GameText>
          </View>
          {status?.reason === 'clockRollback' ? (
            <GameText variant="caption" color={palette.coral}>
              The device clock moved backwards, so today&apos;s reward is locked until the clock
              catches up.
            </GameText>
          ) : null}
        </GameCard>

        <View style={styles.actions}>
          <GameButton
            label={hydrated ? 'Play daily orbit' : 'Loading…'}
            size="lg"
            disabled={!hydrated || !level}
            onPress={playDaily}
          />
          <GameButton
            label={
              claimed
                ? 'Come back tomorrow'
                : completed
                  ? 'Collect reward'
                  : 'Clear the puzzle to collect'
            }
            variant="gold"
            disabled={!hydrated || claimed || !completed || status?.reason === 'clockRollback'}
            onPress={() => {
              const result = completeDailyPuzzle();
              playFeedback(result.allowed ? 'reward' : 'invalid');
            }}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  back: {
    alignSelf: 'flex-start',
  },
  hero: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  reward: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  orbLeft: {
    position: 'absolute',
    top: 72,
    left: -18,
  },
  orbRight: {
    position: 'absolute',
    top: 250,
    right: -16,
  },
});
