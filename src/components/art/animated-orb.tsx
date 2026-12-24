import { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { OrbCanvas } from '@/components/art/orb-canvas';
import { useSettingsStore } from '@/store';
import { motion, type OrbTone } from '@/theme';

type AnimatedOrbProps = {
  size: number;
  tone: OrbTone;
  delay?: number;
  drift?: number;
  style?: StyleProp<ViewStyle>;
};

export function AnimatedOrb({ size, tone, delay = 0, drift = 12, style }: AnimatedOrbProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.set(0);
      return;
    }

    progress.set(
      withDelay(
        delay,
        withRepeat(
          withTiming(1, { duration: motion.floatMs + delay, easing: Easing.inOut(Easing.sin) }),
          -1,
          true,
        ),
      ),
    );
  }, [delay, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -drift * progress.value }, { scale: 1 + progress.value * 0.06 }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[style, animatedStyle]}>
      <OrbCanvas size={size} tone={tone} />
    </Animated.View>
  );
}
