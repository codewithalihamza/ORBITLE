import { useState } from 'react';
import { BOOSTERS, type BoosterId } from '@/game/boosters';
import { BoosterBar } from '@/components/game/booster-bar';
import { lives } from '@/game/rewards';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { HeartMeter } from '@/components/game/mission';
import { useRouter } from 'expo-router';
import { Pressable, FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CoinMark } from '@/components/art/coin-mark';
import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { HudChip } from '@/components/ui/hud-chip';
import { Screen } from '@/components/ui/screen';
import { CHAPTERS, LEVEL_COUNT, LEVELS } from '@/game/data';
import { goBackOrHome } from '@/game/navigation';
import { useStoresHydrated } from '@/game/hooks';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function LevelsScreen() {
  const [pick, choose] = useState<BoosterId | null>(null);
  const boosters = useProgressStore((s) => s.boosters);
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const coins = useProgressStore((state) => state.coins);
  const highestUnlocked = useProgressStore((state) => state.highestUnlocked);
  const starsByLevel = useProgressStore((state) => state.starsByLevel);
  const scoresByLevel = useProgressStore((state) => state.scoresByLevel);
  const completedLevelIds = useProgressStore((state) => state.completedLevelIds);
  const { fontScale } = useWindowDimensions();
  const tileHeight = Math.ceil(130 * Math.max(1, fontScale));
  const isLevelUnlocked = useProgressStore((state) => state.isLevelUnlocked);
  const isLevelCompleted = useProgressStore((state) => state.isLevelCompleted);
  const getStars = useProgressStore((state) => state.getStars);
  const getScore = useProgressStore((state) => state.getScore);
  const completedCount = useProgressStore((state) => state.completedLevelIds.length);

  return (
    <Screen>
      <View style={styles.header}>
        <GameButton
          label="Back"
          variant="ghost"
          style={styles.back}
          onPress={() => goBackOrHome(router)}
        />
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <GameText variant="title">Cosmic trail</GameText>
            <GameText variant="body" color={palette.textMuted}>
              {hydrated
                ? `${completedCount} of ${LEVEL_COUNT} orbits cleared.`
                : 'Restoring saved progress…'}
            </GameText>
          </View>
          <HudChip
            label="COINS"
            value={hydrated ? String(coins) : '—'}
            icon={<CoinMark size={24} />}
          />
        </View>
      </View>

      <HeartMeter />
      <GameText align="center" variant="caption" color={palette.gold}>
        {pick ? BOOSTERS[pick].name + ' · Tap again to cancel' : 'Optional starting booster'}
      </GameText>
      <BoosterBar
        counts={boosters}
        targeting={pick}
        onPress={(id) => (boosters[id] ? choose(id === pick ? null : id) : router.push('/shop'))}
      />
      <FlatList
        key={hydrated ? 'ready' : 'loading'}
        initialScrollIndex={hydrated ? Math.max(0, highestUnlocked - 2) : 0}
        getItemLayout={(_, index) => ({
          length: tileHeight + spacing.sm,
          offset: (tileHeight + spacing.sm) * index,
          index,
        })}
        data={LEVELS}
        keyExtractor={(level) => level.id}
        extraData={[hydrated, highestUnlocked, starsByLevel, scoresByLevel, completedLevelIds]}
        contentContainerStyle={styles.list}

        initialNumToRender={15}
        maxToRenderPerBatch={12}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: level, index }) => {
          const world = CHAPTERS.find((w) => w.id === level.chapterId)!;
          const active = hydrated && isLevelUnlocked(level.id);
          const cleared = isLevelCompleted(level.id);
          const current = highestUnlocked === level.index;
          const accent = active ? world.accent : palette.textMuted;
          const stars = getStars(level.id);
          const side = index % 2 === 0;
          return (
            <Animated.View
              entering={FadeInDown.duration(320)}
              style={{ height: tileHeight, justifyContent: 'center' }}
            >
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: -spacing.sm,
                  left: '50%',
                  borderLeftWidth: 3,
                  borderStyle: 'dotted',
                  borderColor: accent,
                  opacity: 0.58,
                }}
              />
              <Pressable
                disabled={!active}
                accessibilityRole="button"
                accessibilityLabel={
                  world.name + ' level ' + level.id + ' ' + (active ? stars + ' stars' : 'locked')
                }
                onPress={() => {
                  if (!lives(useProgressStore.getState().rewards)) {
                    router.push('/shop');
                    return;
                  }
                  router.push({
                    pathname: '/play/[levelId]',
                    params: { levelId: level.id, ...(pick ? { booster: pick } : {}) },
                  });
                  choose(null);
                }}
                style={{
                  flexDirection: side ? 'row' : 'row-reverse',
                  alignItems: 'center',
                  gap: 12,
                  marginHorizontal: '6%',
                }}
              >
                <View
                  style={{
                    padding: 5,
                    borderRadius: 58,
                    borderWidth: current ? 3 : 1,
                    borderColor: current ? palette.gold : accent,
                    backgroundColor: '#110f32',
                  }}
                >
                  <LinearGradient
                    colors={active ? [world.accent, '#443384', '#19143d'] : ['#414368', '#171832']}
                    style={{
                      width: 82,
                      height: 82,
                      borderRadius: 42,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderTopColor: '#ffffff99',
                      borderTopWidth: 3,
                    }}
                  >
                    <GameText variant="title">{level.id}</GameText>
                    <GameText variant="caption" color={palette.gold}>
                      {active ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'Locked'}
                    </GameText>
                  </LinearGradient>
                </View>
                <View
                  style={{
                    flex: 1,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: accent,
                    backgroundColor: '#151337',
                    padding: 10,
                  }}
                >
                  <GameText variant="caption" color={accent}>
                    {world.name} · {level.difficulty}
                  </GameText>
                  <GameText variant="hud" numberOfLines={1}>
                    {level.name}
                  </GameText>
                  <GameText variant="caption" color={palette.gold}>
                    {level.index % 5 === 0
                      ? '◆ Chest in shop'
                      : cleared
                        ? 'Best ' + getScore(level.id)
                        : active
                          ? 'Launch →'
                          : 'Clear ' + index + ' to unlock'}
                  </GameText>
                </View>
              </Pressable>
            </Animated.View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  back: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 0,
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  chapter: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
