import { memo, useMemo } from 'react';
import { Circle, Group, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { TransitionSnapshot } from './use-orb-transition';
import type { OrbTonePaint } from '@/game/themes';
import type { OrbColor as EngineOrbColor } from '@/game/types';

type PuzzleOrbProps = {
  id: string;
  color: EngineOrbColor;
  radius: number;
  motionProgress: SharedValue<number>;
  popProgress: SharedValue<number>;
  popping: boolean;
  popAt: number;
  fromSnapshot: SharedValue<TransitionSnapshot>;
  toSnapshot: SharedValue<TransitionSnapshot>;

  locked?: boolean;
  special?: import('@/game/types/engine').SpecialOrbKind;
  tone: OrbTonePaint;
};

export const PuzzleOrb = memo(function PuzzleOrb({
  id,
  color,
  radius,
  motionProgress,
  popProgress,
  popping,
  popAt,
  fromSnapshot,
  toSnapshot,

  locked = false,
  special,
  tone,
}: PuzzleOrbProps) {
  const transform = useDerivedValue(() => {
    const a = fromSnapshot.value[id],
      b = toSnapshot.value[id];
    if (!a && !b) return [{ translateX: -100 }, { translateY: -100 }, { scale: 1 }];
    const start = a ?? b!,
      end = b ?? a!;
    const mix = popping ? 0 : motionProgress.value;
    const t = popping ? Math.min(1, Math.max(0, (popProgress.value - popAt) / 125)) : 0;
    const born = special && start.scale < 1 ? Math.max(0, 1 - Math.abs(mix - 0.8) * 5) * 0.24 : 0;
    const scale = popping
      ? Math.max(0.001, (1 - t * t) * (1 + 0.42 * t))
      : start.scale + (1 - start.scale) * mix + born;
    return [
      { translateX: start.x + (end.x - start.x) * mix },
      { translateY: start.y + (end.y - start.y) * mix },
      { scale },
    ];
  });
  const symbol = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    const r = radius * 0.22;
    if (color === 'cyan') {
      path.moveTo(-r, 0).lineTo(r, 0).moveTo(0, -r).lineTo(0, r);
    } else if (color === 'pink') {
      path.moveTo(0, -r).lineTo(r, 0).lineTo(0, r).lineTo(-r, 0).close();
    } else if (color === 'orange') {
      path.moveTo(0, -r).lineTo(r, r).lineTo(-r, r).close();
    } else if (color === 'yellow') {
      path
        .moveTo(-r, -r * 0.5)
        .lineTo(r, -r * 0.5)
        .moveTo(-r, r * 0.5)
        .lineTo(r, r * 0.5);
    } else path.addCircle(0, 0, r);
    return path.build();
  }, [color, radius]);

  const ring =
    special === 'energy'
      ? '#ffd166'
      : special === 'galaxy'
        ? '#ff94fc'
        : special === 'nova'
          ? '#ffab68'
          : special === 'lightning'
            ? '#a8ffff'
            : special
              ? 'white'
              : locked
                ? '#ded7f8'
                : null;
  return (
    <Group transform={transform}>
      <Circle cx={0} cy={0} r={radius}>
        <RadialGradient
          c={vec(-radius * 0.24, -radius * 0.3)}
          r={radius * 1.2}
          colors={[tone.core, tone.mid, tone.shade]}
        />
      </Circle>
      <Circle cx={-radius * 0.26} cy={-radius * 0.28} r={radius * 0.2} color="#ffffffaa" />
      <Path
        path={symbol}
        color="#ffffff99"
        style="stroke"
        strokeWidth={Math.max(1, radius * 0.07)}
        strokeCap="round"
        strokeJoin="round"
      />
      {ring ? (
        <Circle
          cx={0}
          cy={0}
          r={radius * 1.1}
          style="stroke"
          strokeWidth={special ? 2.5 : 1.6}
          color={ring}
        />
      ) : null}
    </Group>
  );
});
