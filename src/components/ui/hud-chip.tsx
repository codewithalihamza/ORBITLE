import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GameText } from '@/components/ui/game-text';
import { usePressGuard } from '@/hooks/use-press-guard';
import { gradients, palette, radii, shadows, spacing } from '@/theme';

type HudChipProps = {
  label: string;
  value: string;
  icon?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function HudChip({ label, value, icon, onPress, accessibilityLabel }: HudChipProps) {
  const guardedOnPress = usePressGuard(onPress ?? noop);
  const body = (
    <LinearGradient
      colors={[...gradients.hud]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.chip}
    >
      {icon}
      <View style={styles.copy}>
        <GameText variant="caption" color={palette.textMuted}>
          {label}
        </GameText>
        <GameText variant="hud">{value}</GameText>
      </View>
    </LinearGradient>
  );

  if (!onPress) {
    return (
      <View style={styles.wrap} accessibilityLabel={accessibilityLabel ?? `${label} ${value}`}>
        {body}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${label} ${value}`}
      onPress={guardedOnPress}
      style={styles.wrap}
    >
      {body}
    </Pressable>
  );
}

function noop() {}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radii.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.line,
    ...shadows.card,
  },
  chip: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  copy: {
    minWidth: 52,
  },
});
