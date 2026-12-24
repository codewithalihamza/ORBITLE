import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { gradients, palette, radii, shadows, spacing } from '@/theme';

type GameCardProps = {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
};

export function GameCard({ children, onPress, disabled = false, style }: GameCardProps) {
  const content = (
    <LinearGradient
      colors={[...gradients.card]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.fill}
    >
      <View style={styles.inner}>{children}</View>
    </LinearGradient>
  );

  if (!onPress) {
    return <View style={[styles.card, style]}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.card, disabled && styles.disabled, style]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.line,
    ...shadows.card,
  },
  fill: {
    borderRadius: radii.lg,
  },
  inner: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  disabled: {
    opacity: 0.5,
  },
});
