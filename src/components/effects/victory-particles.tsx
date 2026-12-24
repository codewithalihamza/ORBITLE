import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { palette } from '@/theme';

const PARTICLE_COUNT = 16;
const COLORS = [palette.gold, palette.cyan, palette.pink, palette.yellow];

type BurstParticleProps = {
  index: number;
  progress: SharedValue<number>;
};

function BurstParticle({ index, progress }: BurstParticleProps) {
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2;
  const speed = 72 + (index % 4) * 18;
  const size = 6 + (index % 3);

  const style = useAnimatedStyle(() => {
    const t = progress.value;
    const drift = t * speed;
    return {
      opacity: Math.max(0, 1 - t),
      transform: [
        { translateX: Math.cos(angle) * drift },
        { translateY: Math.sin(angle) * drift - t * 28 },
        { scale: 1 - t * 0.35 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: COLORS[index % COLORS.length],
        },
        style,
      ]}
    />
  );
}

type VictoryParticlesProps = {
  active: boolean;
  reducedMotion: boolean;
};

function VictoryParticlesComponent({ active, reducedMotion }: VictoryParticlesProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
  }, [active, progress, reducedMotion]);

  if (!active || reducedMotion) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.layer}>
      <View style={styles.burst}>
        {Array.from({ length: PARTICLE_COUNT }, (_, index) => (
          <BurstParticle key={index} index={index} progress={progress} />
        ))}
      </View>
    </View>
  );
}

export const VictoryParticles = memo(VictoryParticlesComponent);

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 0,
  },
  burst: {
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
});
