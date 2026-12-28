import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { GameText } from '@/components/ui/game-text';
import { playFeedback } from '@/services';
import { useSettingsStore } from '@/store';
import { usePressGuard } from '@/hooks/use-press-guard';
import { gradients, motion, palette, radii, shadows, spacing } from '@/theme';

type GameButtonVariant = 'primary' | 'secondary' | 'daily' | 'gold' | 'ghost';
type GameButtonSize = 'sm' | 'md' | 'lg' | 'xl';

type GameButtonProps = {
  label: string;
  onPress: () => void;
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SIZE_STYLES: Record<GameButtonSize, { minHeight: number; fontSize: number; lip: number }> = {
  sm: { minHeight: 44, fontSize: 15, lip: 4 },
  md: { minHeight: 54, fontSize: 17, lip: 5 },
  lg: { minHeight: 64, fontSize: 20, lip: 6 },
  xl: { minHeight: 76, fontSize: 24, lip: 7 },
};

export function GameButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  style,
  accessibilityLabel,
}: GameButtonProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const guardedOnPress = usePressGuard(() => {
    playFeedback('tap');
    onPress();
  });
  const scale = useSharedValue(1);
  const sizing = SIZE_STYLES[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const gradient =
    variant === 'primary'
      ? gradients.play
      : variant === 'daily'
        ? gradients.daily
        : variant === 'gold'
          ? gradients.gold
          : null;
  const lip =
    variant === 'primary'
      ? gradients.playLip
      : variant === 'daily'
        ? gradients.dailyLip
        : variant === 'gold'
          ? gradients.goldLip
          : palette.nebula;
  const labelColor = variant === 'primary' || variant === 'gold' ? palette.void : palette.text;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={guardedOnPress}
      onPressIn={() => {
        if (!reducedMotion) {
          scale.set(withSpring(motion.pressScale, motion.spring));
        }
      }}
      onPressOut={() => {
        scale.set(withSpring(1, motion.spring));
      }}
      style={[
        styles.base,
        variant === 'primary' && shadows.button,
        variant === 'daily' && shadows.glow,
        disabled && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      <View
        style={[
          styles.lip,
          {
            backgroundColor: variant === 'ghost' ? 'transparent' : lip,
            borderRadius: radii.pill,
            paddingBottom: variant === 'ghost' ? 0 : sizing.lip,
          },
        ]}
      >
        {gradient ? (
          <LinearGradient
            colors={[...gradient]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={[styles.face, { minHeight: sizing.minHeight, borderRadius: radii.pill }]}
          >
            <GameText
              variant="button"
              color={labelColor}
              align="center"
              style={{ fontSize: sizing.fontSize }}
            >
              {label}
            </GameText>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.face,
              { minHeight: sizing.minHeight, borderRadius: radii.pill },
              variant === 'secondary' && styles.secondary,
              variant === 'ghost' && styles.ghost,
            ]}
          >
            <GameText
              variant="button"
              color={labelColor}
              align="center"
              style={{ fontSize: sizing.fontSize }}
            >
              {label}
            </GameText>
          </View>
        )}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
  },
  lip: {
    overflow: 'hidden',
  },
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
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
