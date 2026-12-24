import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CoinMark } from '@/components/art/coin-mark';
import { LevelTile } from '@/components/game/level-tile';
import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { HudChip } from '@/components/ui/hud-chip';
import { Screen } from '@/components/ui/screen';
import { CHAPTERS, LEVEL_COUNT, getLevelsByChapter } from '@/game/data';
import { goBackOrHome } from '@/game/navigation';
import { useStoresHydrated } from '@/game/hooks';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function LevelsScreen() {
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const coins = useProgressStore((state) => state.coins);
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

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {CHAPTERS.map((chapter) => (
          <View key={chapter.id} style={styles.chapter}>
            <GameText variant="subtitle" color={chapter.accent}>
              {chapter.name}
            </GameText>
            <GameText variant="caption" color={palette.textMuted}>
              {chapter.subtitle}
            </GameText>
            <View style={styles.grid}>
              {getLevelsByChapter(chapter.id).map((level) => (
                <LevelTile
                  key={level.id}
                  level={level}
                  unlocked={hydrated && isLevelUnlocked(level.id)}
                  completed={hydrated && isLevelCompleted(level.id)}
                  stars={hydrated ? getStars(level.id) : 0}
                  highScore={hydrated ? getScore(level.id) : 0}
                  onPress={() => router.push(`/play/${level.id}`)}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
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
    gap: spacing.lg,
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
