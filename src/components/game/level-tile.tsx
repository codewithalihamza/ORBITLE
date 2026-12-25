import { Pressable, StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { StarRow } from '@/components/ui/star-row';
import type { LevelDefinition } from '@/game/types';
import { palette, radii, spacing } from '@/theme';
import { usePressGuard } from '@/hooks/use-press-guard';

type LevelTileProps = {
  level: LevelDefinition;
  unlocked: boolean;
  completed: boolean;
  stars: number;
  highScore?: number;
  onPress: () => void;
};

export function LevelTile({
  level,
  unlocked,
  completed,
  stars,
  highScore = 0,
  onPress,
}: LevelTileProps) {
  const guardedOnPress = usePressGuard(onPress);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Level ${level.id} ${level.name}`}
      disabled={!unlocked}
      onPress={guardedOnPress}
      style={[styles.tile, !unlocked && styles.locked, completed && styles.completed]}
    >
      <GameText variant="caption" color={unlocked ? palette.cyan : palette.textMuted}>
        {unlocked ? level.id : 'LOCK'}
      </GameText>
      <GameText variant="hud" align="center">
        {level.name}
      </GameText>
      <StarRow stars={stars} />
      <View style={styles.meta}>
        <GameText variant="caption" color={palette.textMuted} align="center">
          {highScore > 0
            ? `Best ${highScore}`
            : `${level.rows}×${level.cols} · ${level.maxMoves} moves`}
        </GameText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: '31%',
    minHeight: 118,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    padding: spacing.sm,
    gap: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locked: {
    opacity: 0.45,
  },
  completed: {
    borderColor: palette.gold,
  },
  meta: {
    minHeight: 28,
  },
});
