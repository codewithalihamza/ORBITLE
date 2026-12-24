import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { OrbitleMark } from '@/components/art/orbitle-mark';
import { GameText } from '@/components/ui/game-text';
import { useSettingsStore } from '@/store';
import { palette, spacing } from '@/theme';

type OrbitleLogoProps = {
  markSize: number;
  compact?: boolean;
};

export function OrbitleLogo({ markSize, compact = false }: OrbitleLogoProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const float = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      float.set(0);
      return;
    }

    float.set(
      withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [float, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -8 * float.value }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={animatedStyle}>
        <OrbitleMark size={markSize} />
      </Animated.View>
      <GameText variant="logo" align="center" style={compact ? styles.logoCompact : undefined}>
        ORBITLE
      </GameText>
      {compact ? null : (
        <GameText variant="caption" color={palette.cyan} align="center">
          TUNE YOUR POCKET GALAXY
        </GameText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  logoCompact: {
    fontSize: 38,
    lineHeight: 44,
  },
});
