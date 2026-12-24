import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { CoinMark } from '@/components/art/coin-mark';
import { GameText } from '@/components/ui/game-text';
import { useSettingsStore } from '@/store';
import { palette, spacing } from '@/theme';

type CoinRewardAnimationProps = {
  amount: number;
  active: boolean;
};

function CoinRewardAnimationComponent({ amount, active }: CoinRewardAnimationProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const reveal = useSharedValue(reducedMotion ? 1 : 0);
  const pop = useSharedValue(reducedMotion ? 1 : 0.9);

  useEffect(() => {
    if (!active) {
      reveal.value = 0;
      pop.value = reducedMotion ? 1 : 0.9;
      return;
    }
    if (reducedMotion) {
      reveal.value = 1;
      pop.value = 1;
      return;
    }
    reveal.value = 0;
    pop.value = 0.9;
    reveal.value = withDelay(
      120,
      withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }),
    );
    pop.value = withSequence(
      withTiming(1.12, { duration: 220, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 180, easing: Easing.inOut(Easing.quad) }),
    );
  }, [active, pop, reducedMotion, reveal]);

  const rowStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ translateY: (1 - reveal.value) * 10 }, { scale: pop.value }],
  }));

  return (
    <Animated.View style={[styles.row, rowStyle]}>
      <CoinMark size={28} />
      <GameText variant="hud" color={palette.yellow} accessibilityLabel={`Plus ${amount} coins`}>
        +{amount} coins
      </GameText>
    </Animated.View>
  );
}

export const CoinRewardAnimation = memo(CoinRewardAnimationComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
