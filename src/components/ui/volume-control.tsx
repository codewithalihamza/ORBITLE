import { Pressable, StyleSheet, View } from 'react-native';
import { GameText } from './game-text';
import { palette, radii, spacing } from '@/theme';

export function VolumeControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <View style={styles.wrap}>
      <GameText variant="caption" color={palette.textMuted}>
        {label} · {Math.round(value * 100)}%
      </GameText>
      <View style={styles.steps}>
        {[0, 0.25, 0.5, 0.75, 1].map((step) => (
          <Pressable
            key={step}
            onPress={() => onChange(step)}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${step * 100} percent`}
            accessibilityState={{ selected: Math.abs(value - step) < 0.01 }}
            style={[styles.step, step <= value && styles.filled]}
          >
            <GameText variant="caption" align="center">
              {step === 0 ? 'Off' : `${step * 100}`}
            </GameText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, padding: spacing.sm },
  steps: { flexDirection: 'row', gap: spacing.xs },
  step: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: palette.card,
  },
  filled: { backgroundColor: palette.nebula },
});
