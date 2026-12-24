import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AnimatedOrb } from '@/components/art/animated-orb';
import { CoinMark } from '@/components/art/coin-mark';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { getLevelById } from '@/game/data';
import { DAILY_REWARD_COINS, getDailyLevelId, getLocalDateKey } from '@/game/daily';
import { useStoresHydrated } from '@/game/hooks';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function DailyChallengeScreen() {
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const highestUnlocked = useProgressStore((state) => state.highestUnlocked);
  const dailyClaimedDate = useProgressStore((state) => state.dailyClaimedDate);
  const dailyAttemptedDate = useProgressStore((state) => state.dailyAttemptedDate);
  const markDailyAttempted = useProgressStore((state) => state.markDailyAttempted);
  const claimDailyReward = useProgressStore((state) => state.claimDailyReward);
  const today = getLocalDateKey();
  const levelId = getDailyLevelId(highestUnlocked, today);
  const level = getLevelById(levelId);
  const claimed = dailyClaimedDate === today;
  const attempted = dailyAttemptedDate === today;

  const playDaily = () => {
    markDailyAttempted();
    router.push(`/play/${levelId}`);
  };

  return (
    <Screen>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <AnimatedOrb size={64} tone="pink" delay={80} style={styles.orbLeft} />
        <AnimatedOrb size={52} tone="yellow" delay={240} style={styles.orbRight} />
      </View>

      <GameButton
        label="Back"
        variant="ghost"
        size="sm"
        style={styles.back}
        onPress={() => router.back()}
      />

      <View style={styles.hero}>
        <GameText variant="caption" color={palette.pink} align="center">
          DAILY ORBIT
        </GameText>
        <GameText variant="title" align="center">
          Daily Challenge
        </GameText>
        <GameText variant="body" color={palette.textMuted} align="center">
          One featured puzzle each day. Clear it, then collect the coin spark.
        </GameText>
      </View>

      <GameCard>
        <GameText variant="caption" color={palette.cyan}>
          {today}
        </GameText>
        <GameText variant="subtitle">{level?.name ?? 'Unknown orbit'}</GameText>
        <GameText variant="body" color={palette.textMuted}>
          {level
            ? `${level.rows}×${level.cols} · ${level.maxMoves} moves · ${level.rewardCoins} coins`
            : 'The daily orbit is still forming.'}
        </GameText>
        <View style={styles.reward}>
          <CoinMark size={28} />
          <GameText variant="hud" color={palette.yellow}>
            {claimed ? 'Reward collected' : `+${DAILY_REWARD_COINS} coins`}
          </GameText>
        </View>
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
            claimed ? 'Come back tomorrow' : attempted ? 'Collect reward' : 'Play first to collect'
          }
          variant="gold"
          disabled={!hydrated || claimed || !attempted}
          onPress={() => {
            claimDailyReward();
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
