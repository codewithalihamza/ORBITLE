import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSettingsStore } from '@/store/settings-store';
import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { MAX_STARS } from '@/game/engine';
import { palette, spacing } from '@/theme';

type StarRowProps = {
  stars: number;
  celebrate?: boolean;
};

export function StarRow({ stars, celebrate = false }: StarRowProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  return (
    <View
      style={[styles.row, celebrate && { justifyContent: 'center', gap: 18, paddingVertical: 12 }]}
      accessibilityLabel={`${stars} of ${MAX_STARS} stars`}
    >
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const filled = index < stars;
        return (
          <Animated.View
            key={index}
            entering={
              celebrate && !reducedMotion
                ? (filled ? ZoomIn : FadeIn).delay(150 + index * 180).duration(300)
                : undefined
            }
          >
            <GameText
              style={celebrate ? { fontSize: 48, lineHeight: 58 } : undefined}
              variant="caption"
              color={filled ? palette.gold : palette.line}
            >
              ★
            </GameText>
          </Animated.View>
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
