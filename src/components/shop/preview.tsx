import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
  interpolate,
  Extrapolation,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';
import { useSettingsStore } from '@/store';
import { GameText } from '@/components/ui/game-text';
import { palette } from '@/theme';
import type { BoosterId } from '@/game/boosters';
import type { OrbThemeDefinition, OrbTonePaint } from '@/game/themes';
import type { Product } from '@/game/rewards';

export const icons = {
  hammer: '🔨',
  rainbow: '🌈',
  strike: '⚡',
  shuffle: '🔀',
  extraMoves: '+5',
  refill: '💗',
  pack: '🎁',
  offer: '🚀',
  small: '💰',
  large: '🪙',
};
function useLoop() {
  const t = useSharedValue(0);
  const reduced = useSettingsStore((s) => s.reducedMotion);
  useFocusEffect(
    useCallback(() => {
      t.set(reduced ? 0.32 : 0);
      if (!reduced) t.set(withRepeat(withTiming(1, { duration: 2700, easing: Easing.linear }), -1));
      return () => cancelAnimation(t);
    }, [reduced, t]),
  );
  return t;
}
const grid = [
  'pink',
  'cyan',
  'yellow',
  'violet',
  'orange',
  'violet',
  'orange',
  'cyan',
  'pink',
  'yellow',
  'pink',
  'violet',
  'orange',
  'cyan',
  'pink',
] as const;
const symbols = { cyan: '+', violet: '○', orange: '△', pink: '◇', yellow: '=' };
export function Gem({
  tone,
  size = 34,
  mark,
}: {
  tone: OrbTonePaint;
  size?: number;
  mark?: string;
}) {
  return (
    <LinearGradient
      colors={[tone.core, tone.mid, tone.shade]}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderTopWidth: 1,
        borderColor: '#ffffffaa',
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: size * 0.18,
          height: size * 0.18,
          borderRadius: 9,
          backgroundColor: '#ffffffbd',
          left: size * 0.2,
          top: size * 0.14,
        }}
      />
      <Text style={{ color: 'white', fontWeight: '900', fontSize: size * 0.46 }}>{mark}</Text>
    </LinearGradient>
  );
}
function DemoCell({
  i,
  theme,
  mode,
  time,
}: {
  i: number;
  theme: OrbThemeDefinition;
  mode?: BoosterId;
  time: SharedValue<number>;
}) {
  const color = grid[i]!;
  const row = Math.floor(i / 5),
    col = i % 5;
  const linked = color === 'cyan';
  const hit =
    mode === 'hammer'
      ? i === 7
      : mode === 'strike'
        ? row === 1 || col === 2
        : mode === 'shuffle'
          ? false
          : linked;
  const delay = mode ? 0 : row * 0.085;
  const style = useAnimatedStyle(() => {
    const t = time.value;
    const swap =
      mode === 'shuffle'
        ? interpolate(t, [0.18, 0.52, 0.76, 0.97], [0, 1, 1, 0], Extrapolation.CLAMP)
        : 0;
    const scale = hit
      ? interpolate(
          t,
          [0.12 + delay, 0.25 + delay, 0.46, 0.56, 0.68, 0.82, 0.94],
          [1, 1.22, 1.22, 0.04, 0.04, 1.08, 1],
          Extrapolation.CLAMP,
        )
      : 1;
    const drop = hit ? interpolate(t, [0.57, 0.66, 0.83], [0, -34, 0], Extrapolation.CLAMP) : 0;
    return {
      opacity: Math.min(1, scale),
      transform: [
        { translateX: (4 - col * 2) * 41 * swap },
        { translateY: drop + (2 - row * 2) * 41 * swap },
        { scale },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ width: 41, height: 41, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Gem tone={theme.tones[color]} mark={symbols[color]} />
    </Animated.View>
  );
}
export function BoardDemo({ theme, mode }: { theme: OrbThemeDefinition; mode?: BoosterId }) {
  const t = useLoop();
  const flash = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0.28, 0.41, 0.54], [0, 1, 0], Extrapolation.CLAMP),
  }));
  if (mode === 'extraMoves') return <Transfer before="3" after="8" caption="Moves left" time={t} />;
  return (
    <View
      style={{
        height: 170,
        backgroundColor: '#0c092d',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <View style={{ width: 205, flexDirection: 'row', flexWrap: 'wrap' }}>
        {grid.map((_, i) => (
          <DemoCell key={i} i={i} theme={theme} mode={mode} time={t} />
        ))}
      </View>
      {mode === 'strike' ? (
        <Animated.View
          style={[{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }, flash]}
        >
          <View style={{ width: 220, height: 4, backgroundColor: 'white' }} />
          <View style={{ height: 142, width: 4, position: 'absolute', backgroundColor: 'white' }} />
        </Animated.View>
      ) : null}
      {mode === 'hammer' ? (
        <Animated.Text style={[{ position: 'absolute', fontSize: 38, marginBottom: 32 }, flash]}>
          🔨
        </Animated.Text>
      ) : null}
    </View>
  );
}
function Transfer({
  before,
  after,
  caption,
  time,
}: {
  before: string;
  after: string;
  caption: string;
  time: SharedValue<number>;
}) {
  const pulse = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(time.value, [0, 0.32, 0.48, 0.72, 1], [0.87, 1, 1.13, 1, 0.87]) },
    ],
    opacity: interpolate(time.value, [0, 0.32, 0.72, 1], [0.55, 1, 1, 0.55]),
  }));
  return (
    <View
      style={{
        minHeight: 152,
        backgroundColor: '#100d34',
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <GameText variant="caption" color={palette.cyan}>
        {caption}
      </GameText>
      <GameText variant="subtitle">{before}</GameText>
      <Animated.View style={pulse}>
        <GameText variant="title" color={palette.gold}>
          ↓ {after}
        </GameText>
      </Animated.View>
    </View>
  );
}
export function CargoDemo({ id }: { id: Product }) {
  const t = useLoop();
  const result = {
    refill: '♥ ♥ ♥ ♥ ♥',
    offer: '🔨 🌈 🔀 ⚡ +5',
    pack: '🔨   ⚡',
    small: '60 coins',
    large: '240 coins',
  };
  return (
    <Transfer
      time={t}
      caption={
        id === 'refill'
          ? 'Restore your lives'
          : id === 'pack' || id === 'offer'
            ? 'Add to inventory'
            : 'Add to wallet'
      }
      before={id === 'small' ? '★ 3' : id === 'large' ? '★ 10' : icons[id]}
      after={result[id]}
    />
  );
}
export function PrizeDemo() {
  const t = useLoop();
  return (
    <Transfer time={t} before="★ ★ ★" after="🎁 → 🪙" caption="Clear five levels to earn a chest" />
  );
}
