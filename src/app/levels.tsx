import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { LevelCard } from '@/components/game/level-card';
import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { CHAPTERS, getLevelsByChapter } from '@/game/data';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function LevelsScreen() {
  const router = useRouter();
  const isLevelUnlocked = useProgressStore((state) => state.isLevelUnlocked);
  const getStars = useProgressStore((state) => state.getStars);

  return (
    <Screen>
      <View style={styles.header}>
        <GameButton
          label="Back"
          variant="ghost"
          style={styles.back}
          onPress={() => router.back()}
        />
        <GameText variant="title">Level map</GameText>
        <GameText variant="body" color={palette.textMuted}>
          Clear a gate to light the next orbit.
        </GameText>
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
            {getLevelsByChapter(chapter.id).map((level) => (
              <LevelCard
                key={level.id}
                level={level}
                unlocked={isLevelUnlocked(level.id)}
                stars={getStars(level.id)}
                onPress={() => router.push(`/play/${level.id}`)}
              />
            ))}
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
});
