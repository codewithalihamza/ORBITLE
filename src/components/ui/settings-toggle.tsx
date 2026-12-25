import { Pressable, StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { palette, radii, spacing } from '@/theme';
import { usePressGuard } from '@/hooks/use-press-guard';

type SettingsToggleProps = {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

export function SettingsToggle({ label, description, value, onValueChange }: SettingsToggleProps) {
  const guardedOnPress = usePressGuard(() => onValueChange(!value));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: value }}
      onPress={guardedOnPress}
      style={styles.row}
    >
      <View style={styles.copy}>
        <GameText variant="subtitle">{label}</GameText>
        <GameText variant="caption" color={palette.textMuted}>
          {description}
        </GameText>
      </View>
      <View style={[styles.track, value && styles.trackOn]}>
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.card,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: palette.line,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
  track: {
    width: 52,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: palette.nebula,
    padding: 3,
    justifyContent: 'center',
  },
  trackOn: {
    backgroundColor: palette.cyan,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.text,
  },
  thumbOn: {
    alignSelf: 'flex-end',
    backgroundColor: palette.void,
  },
});
