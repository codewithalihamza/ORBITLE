import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CoinMark } from '@/components/art/coin-mark';
import { LevelTile } from '@/components/game/level-tile';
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
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const coins = useProgressStore((state) => state.coins);
  const highestUnlocked = useProgressStore((state) => state.highestUnlocked);
  const starsByLevel = useProgressStore((state) => state.starsByLevel);
  const scoresByLevel = useProgressStore((state) => state.scoresByLevel);
  const completedLevelIds = useProgressStore((state) => state.completedLevelIds);
  const { fontScale } = useWindowDimensions();
  const tileHeight = Math.ceil(216 * Math.max(1, fontScale));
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
            <GameText variant="title">Select a level</GameText>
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

      <FlatList
        key={hydrated ? 'ready' : 'loading'}
        initialScrollIndex={hydrated ? Math.floor((highestUnlocked - 1) / 3) : 0}
        getItemLayout={(_, index) => ({
          length: tileHeight + spacing.sm,
          offset: (tileHeight + spacing.sm) * index,
          index,
        })}
        data={LEVELS}
        numColumns={3}
        keyExtractor={(level) => level.id}
        extraData={[hydrated, highestUnlocked, starsByLevel, scoresByLevel, completedLevelIds]}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.grid}
        initialNumToRender={15}
        maxToRenderPerBatch={12}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: level }) => (
          <LevelTile
            level={level}
            height={tileHeight}
            unlocked={hydrated && isLevelUnlocked(level.id)}
            completed={hydrated && isLevelCompleted(level.id)}
            current={Number(level.id) === highestUnlocked}
            chapterName={CHAPTERS.find((chapter) => chapter.id === level.chapterId)?.name}
            stars={hydrated ? getStars(level.id) : 0}
            highScore={hydrated ? getScore(level.id) : 0}
            onPress={() => router.push(`/play/${level.id}`)}
          />
        )}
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
