import { LinearGradient } from 'expo-linear-gradient';
import { Text, Pressable, StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';

import { GameText } from '@/components/ui/game-text';
import { BOOSTERS, type BoosterId } from '@/game/boosters';
import { palette, radii } from '@/theme';
import { usePressGuard } from '@/hooks/use-press-guard';

type BoosterBarProps = {
  counts: Record<BoosterId, number>;
  targeting: BoosterId | null;
  disabled?: boolean;
  onPress: (id: BoosterId) => void;
};

const icons = { hammer: '🔨', rainbow: '🌈', strike: '⚡', shuffle: '🔀', extraMoves: '+5' };
const shades = {
  hammer: '#f37391',
  rainbow: '#ac6af8',
  strike: '#ffb432',
  shuffle: '#37b8e7',
  extraMoves: '#26ce9a',
};
const ORDER: BoosterId[] = ['hammer', 'rainbow', 'strike', 'shuffle', 'extraMoves'];

export function BoosterBar({ counts, targeting, disabled = false, onPress }: BoosterBarProps) {
  return (
    <View style={styles.row}>
      {ORDER.map((id) => {
        const booster = BOOSTERS[id];
        const count = counts[id] ?? 0;
        const active = targeting === id;
        return (
          <BoosterButton
            key={id}
            disabled={disabled}
            accessibilityLabel={`${booster.name}, ${count} left`}
            onPress={() => onPress(id)}
            style={[styles.chip, active && styles.active, (disabled || count <= 0) && styles.dim]}
          >
            <LinearGradient
              colors={active ? ['#fffbd0', '#f29924'] : [shades[id], '#251455']}
              style={styles.medal}
            >
              <Text style={styles.icon}>{icons[id]}</Text>
              <View style={styles.badge}>
                <GameText variant="caption" color={palette.gold}>
                  {count || '+'}
                </GameText>
              </View>
            </LinearGradient>
          </BoosterButton>
        );
      })}
    </View>
  );
}

function BoosterButton({
  accessibilityLabel,
  disabled,
  onPress,
  style,
  children,
}: {
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
  style: object;
  children: ReactNode;
}) {
  const guardedOnPress = usePressGuard(onPress);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={guardedOnPress}
      style={style}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  medal: {
    borderRadius: 17,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 2,
    borderColor: '#ffffff80',
  },
  icon: {
    fontSize: 24,
    fontWeight: '900',
    color: 'white',
    textShadowColor: '#412262',
    textShadowRadius: 3,
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -3,
    minWidth: 19,
    alignItems: 'center',
    backgroundColor: '#130b35',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ffe082',
  },
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  chip: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    paddingVertical: 1,
    paddingHorizontal: 1,
    justifyContent: 'center',
    gap: 2,
  },
  active: {
    backgroundColor: palette.cyan,
    borderColor: palette.cyan,
  },
  dim: {
    opacity: 0.84,
  },
});
