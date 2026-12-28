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
  current?: boolean;
  chapterName?: string;
  stars: number;
  highScore?: number;
  height?: number;
  onPress: () => void;
};

export function LevelTile({
  level,
  unlocked,
  completed,
  current = false,
  chapterName,
  stars,
  highScore = 0,
  height = 216,
  onPress,
}: LevelTileProps) {
  const guardedOnPress = usePressGuard(onPress);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Level ${level.id} ${level.name}`}
      accessibilityState={{ disabled: !unlocked, selected: current }}
      disabled={!unlocked}
      onPress={guardedOnPress}
      style={[
        styles.tile,
        { height },
        !unlocked && styles.locked,
        completed && styles.completed,
        current && styles.current,
      ]}
    >
      <GameText variant="caption" color={unlocked ? palette.cyan : palette.textMuted}>
        {unlocked ? `${current ? 'PLAY | ' : ''}${level.id}` : 'LOCK'}
      </GameText>
      <GameText variant="hud" align="center" numberOfLines={2}>
        {level.name}
      </GameText>
      <StarRow stars={stars} />
      {chapterName ? (
        <GameText variant="caption" color={palette.textMuted} align="center">
          {chapterName}
        </GameText>
      ) : null}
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
  current: { borderColor: palette.cyan, backgroundColor: palette.nebula, borderWidth: 2 },
  completed: {
    borderColor: palette.gold,
  },
  meta: {
    minHeight: 28,
  },
});
