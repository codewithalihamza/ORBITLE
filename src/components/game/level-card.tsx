import { StyleSheet, View } from 'react-native';

import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { StarRow } from '@/components/ui/star-row';
import type { LevelDefinition } from '@/game/types';
import { palette, spacing } from '@/theme';

type LevelCardProps = {
  level: LevelDefinition;
  unlocked: boolean;
  stars: number;
  onPress: () => void;
};

export function LevelCard({ level, unlocked, stars, onPress }: LevelCardProps) {
  return (
    <GameCard onPress={onPress} disabled={!unlocked}>
      <View style={styles.row}>
        <View style={styles.meta}>
          <GameText variant="caption" color={palette.cyan}>
            LEVEL {level.id}
          </GameText>
          <GameText variant="subtitle">{level.name}</GameText>
          <GameText variant="caption" color={palette.textMuted}>
            {unlocked ? `${level.rows}×${level.cols} · ${level.maxMoves} moves` : 'Locked'}
          </GameText>
        </View>
        <StarRow stars={stars} />
      </View>
    </GameCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  meta: {
    flex: 1,
    gap: spacing.xs,
  },
});
