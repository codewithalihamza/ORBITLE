import { Pressable, StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { StarRow } from '@/components/ui/star-row';
import type { LevelDefinition } from '@/game/types';
import { palette, radii, spacing } from '@/theme';

type LevelCardProps = {
  level: LevelDefinition;
  unlocked: boolean;
  stars: number;
  onPress: () => void;
};

export function LevelCard({ level, unlocked, stars, onPress }: LevelCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!unlocked}
      onPress={onPress}
      style={[styles.card, !unlocked && styles.locked]}
    >
      <View style={styles.meta}>
        <GameText variant="caption" color={palette.cyan}>
          LEVEL {level.id}
        </GameText>
        <GameText variant="subtitle">{level.name}</GameText>
        <GameText variant="caption" color={palette.textMuted}>
          {unlocked ? `${level.ringCount} rings · ${level.moveBudget} moves` : 'Locked'}
        </GameText>
      </View>
      <StarRow stars={stars} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  locked: {
    opacity: 0.5,
  },
  meta: {
    flex: 1,
    gap: spacing.xs,
  },
});
