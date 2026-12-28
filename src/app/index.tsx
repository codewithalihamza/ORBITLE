import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AnimatedOrb } from '@/components/art/animated-orb';
import { CoinMark } from '@/components/art/coin-mark';
import { OrbitleLogo } from '@/components/game/orbitle-logo';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { HudChip } from '@/components/ui/hud-chip';
import { IconButton } from '@/components/ui/icon-button';
import { Screen } from '@/components/ui/screen';
import { FIRST_LEVEL_ID } from '@/game/data';
import { loginRewardForStreak } from '@/game/daily';
import { useStoresHydrated } from '@/game/hooks';
import { playFeedback } from '@/services';
import { isLowMemoryDevice } from '@/services/device-profile';
import { useProgressStore, useSettingsStore } from '@/store';
import { palette, spacing } from '@/theme';
import { usePressGuard } from '@/hooks/use-press-guard';

export default function HomeScreen() {
  const router = useRouter();
  const tutorialCompleted = useSettingsStore((state) => state.tutorialCompleted);
  const hydrated = useStoresHydrated();
  const { width, height } = useWindowDimensions();
  const lastPlayedLevelId = useProgressStore((state) => state.lastPlayedLevelId);
  const coins = useProgressStore((state) => state.coins);
  const highestUnlocked = useProgressStore((state) => state.highestUnlocked);
  const starsByLevel = useProgressStore((state) => state.starsByLevel);
  const loginStreak = useProgressStore((state) => state.loginStreak);
  const getDailyLoginStatus = useProgressStore((state) => state.getDailyLoginStatus);
  const claimDailyLoginReward = useProgressStore((state) => state.claimDailyLoginReward);
  const touchDailyClock = useProgressStore((state) => state.touchDailyClock);
  const continueLevelId = lastPlayedLevelId ?? FIRST_LEVEL_ID;
  const loginStatus = hydrated ? getDailyLoginStatus() : null;
  const nextLoginReward = loginRewardForStreak(
    loginStatus?.allowed ? loginStatus.nextStreak : Math.max(1, loginStreak),
  );
  const compact = height < 720 || width < 370;
  const veryCompact = height < 620;
  const lowMemory = isLowMemoryDevice();
  const markSize = compact
    ? Math.max(88, Math.min(width * 0.42, height * 0.18, 136))
    : Math.max(108, Math.min(width * 0.42, height * 0.22, 168));
  const orbSize = compact ? 54 : 68;
  const [walletOpen, setWalletOpen] = useState(false);
  const starCount = Object.values(starsByLevel).reduce((sum, value) => sum + value, 0);
  const openHowTo = usePressGuard(() => router.push('/how-to-play'));

  useEffect(() => {
    if (hydrated) {
      touchDailyClock();
    }
  }, [hydrated, touchDailyClock]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.screen}>
          {lowMemory ? null : (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <AnimatedOrb
                size={orbSize}
                tone="cyan"
                delay={0}
                drift={14}
                style={[styles.orb, styles.orbA]}
              />
              <AnimatedOrb
                size={orbSize * 0.82}
                tone="pink"
                delay={280}
                drift={18}
                style={[styles.orb, styles.orbB]}
              />
              <AnimatedOrb
                size={orbSize * 0.7}
                tone="yellow"
                delay={520}
                drift={12}
                style={[styles.orb, styles.orbC]}
              />
              <AnimatedOrb
                size={orbSize * 0.9}
                tone="violet"
                delay={160}
                drift={16}
                style={[styles.orb, styles.orbD]}
              />
              <AnimatedOrb
                size={orbSize * 0.64}
                tone="orange"
                delay={740}
                drift={10}
                style={[styles.orb, styles.orbE]}
              />
            </View>
          )}

          <View style={styles.hud}>
            <HudChip
              label="LEVEL"
              value={hydrated ? continueLevelId : '—'}
              onPress={() => router.push('/levels')}
            />
            <View style={styles.hudRight}>
              <HudChip
                label="COINS"
                value={hydrated ? String(coins) : '—'}
                icon={<CoinMark size={28} />}
                onPress={() => setWalletOpen((open) => !open)}
              />
              <IconButton accessibilityLabel="Settings" onPress={() => router.push('/settings')} />
            </View>
          </View>

          {walletOpen ? (
            <GameCard style={styles.wallet}>
              <GameText variant="subtitle">Star vault</GameText>
              <GameText variant="body" color={palette.textMuted}>
                {hydrated
                  ? `${coins} coins and ${starCount} stars. Login streak ${loginStreak}.`
                  : 'Opening your vault…'}
              </GameText>
              <GameButton
                label={
                  loginStatus?.allowed
                    ? `Claim login gift · +${nextLoginReward}`
                    : loginStatus?.reason === 'clockRollback'
                      ? 'Clock rollback blocked'
                      : 'Login gift claimed'
                }
                variant="gold"
                size="sm"
                disabled={!hydrated || !loginStatus?.allowed}
                onPress={() => {
                  const result = claimDailyLoginReward();
                  playFeedback(result.allowed ? 'reward' : 'invalid');
                }}
              />
              <GameButton
                label="Daily Challenge"
                variant="daily"
                size="sm"
                onPress={() => router.push('/daily')}
              />
              <GameButton
                label="Shop"
                variant="secondary"
                size="sm"
                onPress={() => router.push('/shop')}
              />
            </GameCard>
          ) : null}

          <View style={[styles.hero, compact && styles.heroCompact]}>
            <OrbitleLogo markSize={markSize} compact={compact} />
            <GameText
              variant={compact ? 'caption' : 'body'}
              color={palette.textMuted}
              align="center"
            >
              Link matching orbs, clear each objective, and open the next level.
            </GameText>
          </View>

          <View style={[styles.actions, compact && styles.actionsCompact]}>
            <GameButton
              label={hydrated ? 'Play' : 'Loading…'}
              size={veryCompact ? 'lg' : 'xl'}
              disabled={!hydrated}
              onPress={() => {
                router.push(
                  tutorialCompleted ? `/play/${continueLevelId}` : '/how-to-play?onboarding=true',
                );
              }}
            />
            <GameButton
              label={
                loginStatus?.allowed ? `Claim login gift · +${nextLoginReward}` : 'Daily Challenge'
              }
              variant="daily"
              size={veryCompact ? 'md' : 'lg'}
              disabled={!hydrated}
              onPress={() => {
                if (loginStatus?.allowed) {
                  const result = claimDailyLoginReward();
                  playFeedback(result.allowed ? 'reward' : 'invalid');
                  return;
                }
                router.push('/daily');
              }}
            />
            <GameButton
              label="Level select"
              variant="secondary"
              disabled={!hydrated}
              onPress={() => router.push('/levels')}
            />
            <GameButton
              label="Shop"
              variant="secondary"
              size={veryCompact ? 'md' : 'lg'}
              disabled={!hydrated}
              onPress={() => router.push('/shop')}
            />
            <Pressable onPress={openHowTo} style={styles.howTo}>
              <GameText variant="caption" color={palette.cyan} align="center">
                How to play
              </GameText>
            </Pressable>
            <GameText variant="caption" color={palette.textMuted} align="center">
              {hydrated ? `Level ${highestUnlocked} is open` : 'Restoring saved progress'}
            </GameText>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  screen: {
    flex: 1,
  },
  hud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    zIndex: 2,
  },
  hudRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  wallet: {
    marginTop: spacing.sm,
    zIndex: 2,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  heroCompact: {
    gap: spacing.sm,
  },
  actions: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    zIndex: 2,
  },
  actionsCompact: {
    gap: spacing.xs,
  },
  howTo: {
    paddingVertical: spacing.xs,
  },
  orb: {
    position: 'absolute',
  },
  orbA: {
    top: '18%',
    left: 0,
  },
  orbB: {
    top: '14%',
    right: 0,
  },
  orbC: {
    top: '42%',
    right: 8,
  },
  orbD: {
    bottom: '28%',
    left: 4,
  },
  orbE: {
    bottom: '34%',
    right: 18,
  },
});
