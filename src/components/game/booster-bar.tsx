import { Pressable, StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { BOOSTERS, type BoosterId } from '@/game/boosters';
import { palette, radii, spacing } from '@/theme';

type BoosterBarProps = {
  counts: Record<BoosterId, number>;
  targeting: BoosterId | null;
  disabled?: boolean;
  onPress: (id: BoosterId) => void;
};

const ORDER: BoosterId[] = ['hammer', 'rainbow', 'extraMoves'];

export function BoosterBar({ counts, targeting, disabled = false, onPress }: BoosterBarProps) {
  return (
    <View style={styles.row}>
      {ORDER.map((id) => {
        const booster = BOOSTERS[id];
        const count = counts[id] ?? 0;
        const active = targeting === id;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`${booster.name}, ${count} left`}
            disabled={disabled}
            onPress={() => onPress(id)}
            style={[styles.chip, active && styles.active, (disabled || count <= 0) && styles.dim]}
          >
            <GameText variant="caption" color={active ? palette.void : palette.cyan} align="center">
              {booster.name}
            </GameText>
            <GameText variant="hud" color={active ? palette.void : palette.text} align="center">
              {count}
            </GameText>
            <GameText
              variant="caption"
              color={active ? palette.void : palette.textMuted}
              align="center"
            >
              {booster.cost} coins
            </GameText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    flex: 1,
    minHeight: 72,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
    gap: 2,
  },
  active: {
    backgroundColor: palette.cyan,
    borderColor: palette.cyan,
  },
  dim: {
    opacity: 0.7,
  },
});
