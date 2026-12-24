import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { MAX_STARS } from '@/game/engine';
import { palette, spacing } from '@/theme';

type StarRowProps = {
  stars: number;
};

export function StarRow({ stars }: StarRowProps) {
  return (
    <View style={styles.row} accessibilityLabel={`${stars} of ${MAX_STARS} stars`}>
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const filled = index < stars;
        return (
          <GameText key={index} variant="caption" color={filled ? palette.gold : palette.line}>
            ★
          </GameText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
});
