import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useSettingsStore } from '@/store';
import { usePressGuard } from '@/hooks/use-press-guard';
import { gradients, motion, palette, radii, shadows } from '@/theme';

type IconButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconButton({ accessibilityLabel, onPress }: IconButtonProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const guardedOnPress = usePressGuard(onPress);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={guardedOnPress}
      onPressIn={() => {
        if (!reducedMotion) {
          scale.set(withSpring(motion.pressScale, motion.spring));
        }
      }}
      onPressOut={() => {
        scale.set(withSpring(1, motion.spring));
      }}
      style={[styles.wrap, animatedStyle]}
    >
      <LinearGradient colors={[...gradients.settings]} style={styles.face}>
        <View style={styles.gear}>
          <View style={styles.toothH} />
          <View style={styles.toothV} />
          <View style={styles.toothD1} />
          <View style={styles.toothD2} />
          <View style={styles.hub} />
        </View>
      </LinearGradient>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.line,
    ...shadows.card,
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gear: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toothH: {
    position: 'absolute',
    width: 22,
    height: 7,
    borderRadius: 3,
    backgroundColor: palette.cyan,
  },
  toothV: {
    position: 'absolute',
    width: 7,
    height: 22,
    borderRadius: 3,
    backgroundColor: palette.cyan,
  },
  toothD1: {
    position: 'absolute',
    width: 22,
    height: 7,
    borderRadius: 3,
    backgroundColor: palette.cyan,
    transform: [{ rotate: '45deg' }],
  },
  toothD2: {
    position: 'absolute',
    width: 22,
    height: 7,
    borderRadius: 3,
    backgroundColor: palette.cyan,
    transform: [{ rotate: '-45deg' }],
  },
  hub: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.midnight,
    borderWidth: 2,
    borderColor: palette.yellow,
  },
});
