import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { GameText } from '@/components/ui/game-text';
import { useSettingsStore } from '@/store';
import { palette, radii, spacing } from '@/theme';

type GameButtonVariant = 'primary' | 'secondary' | 'ghost';

type GameButtonProps = {
  label: string;
  onPress: () => void;
  variant?: GameButtonVariant;
  disabled?: boolean;
  style?: ViewStyle;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function GameButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: GameButtonProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        if (!reducedMotion) {
          scale.set(withSpring(0.97, { damping: 18, stiffness: 260 }));
        }
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 16, stiffness: 220 }));
      }}
      style={[
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        disabled && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      <GameText
        variant="button"
        color={variant === 'primary' ? palette.void : palette.text}
        align="center"
      >
        {label}
      </GameText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primary: {
    backgroundColor: palette.cyan,
  },
  secondary: {
    backgroundColor: palette.cardRaised,
    borderWidth: 1,
    borderColor: palette.line,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.45,
  },
});
