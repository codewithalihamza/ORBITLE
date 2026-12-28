import { memo, useEffect, useMemo } from 'react';
import {
  BlurMask,
  Circle,
  Group,
  Path,
  RadialGradient,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import {
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import type { TransitionSnapshot } from './use-orb-transition';
import type { OrbTonePaint } from '@/game/themes';
import type { OrbColor as EngineOrbColor } from '@/game/types';

type PuzzleOrbProps = {
  id: string;
  color: EngineOrbColor;
  radius: number;
  motionProgress: SharedValue<number>;
  popProgress: SharedValue<number>;
  poppingIds: SharedValue<string[]>;
  fromSnapshot: SharedValue<TransitionSnapshot>;
  toSnapshot: SharedValue<TransitionSnapshot>;
  selected: boolean;
  reducedMotion: boolean;
  locked?: boolean;
  special?: 'energy' | 'rainbow';
  tone: OrbTonePaint;
};

export const PuzzleOrb = memo(function PuzzleOrb({
  id,
  color,
  radius,
  motionProgress,
  popProgress,
  poppingIds,
  fromSnapshot,
  toSnapshot,
  selected,
  reducedMotion,
  locked = false,
  special,
  tone,
}: PuzzleOrbProps) {
  const selectionScale = useSharedValue(1);
  useEffect(() => {
    selectionScale.value = reducedMotion
      ? selected
        ? 1.08
        : 1
      : withSpring(selected ? 1.08 : 1, { damping: 15, stiffness: 300 });
  }, [reducedMotion, selected, selectionScale]);
  const cx = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const baseX = from && to ? from.x + (to.x - from.x) * mix : (to?.x ?? from?.x ?? 0);
    return baseX;
  });

  const cy = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const baseY = from && to ? from.y + (to.y - from.y) * mix : (to?.y ?? from?.y ?? 0);
    return baseY;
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
  const symbolTransform = useDerivedValue(() => [
    { translateX: cx.value },
    { translateY: cy.value },
    { scale: selectionScale.value },
  ]);

  const scale = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const travelScale = from && to ? from.scale + (to.scale - from.scale) * mix : 1;
    const selectedScale = selectionScale.value;
    const isPopping = poppingIds.value.includes(id);
    const popScale = isPopping ? 1 - popProgress.value * 0.7 : 1;
    const popFade = isPopping ? 1 - popProgress.value : 1;
    return travelScale * selectedScale * popScale * popFade;
  });

  const opacity = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const base = from && to ? from.opacity + (to.opacity - from.opacity) * mix : 1;
    const isPopping = poppingIds.value.includes(id);
    const popFade = isPopping ? 1 - popProgress.value : 1;
    return base * popFade;
  });

  const drawRadius = useDerivedValue(() => radius * scale.value);
  const gradientCenter = useDerivedValue(() =>
    vec(cx.value - radius * 0.24, cy.value - radius * 0.3),
  );
  const gleamX = useDerivedValue(() => cx.value - radius * 0.26);
  const gleamY = useDerivedValue(() => cy.value - radius * 0.28);
  const gleamRadius = useDerivedValue(() => radius * 0.2 * scale.value);
  const haloRadius = useDerivedValue(() => radius * 1.18 * scale.value);

  return (
    <Group opacity={opacity}>
      <Circle cx={cx} cy={cy} r={drawRadius} color={tone.glow}>
        {selected && !reducedMotion ? <BlurMask blur={6} style="normal" /> : null}
      </Circle>
      <Circle cx={cx} cy={cy} r={drawRadius}>
        <RadialGradient
          c={gradientCenter}
          r={radius * 1.2}
          colors={[tone.core, tone.mid, tone.shade]}
        />
      </Circle>
      <Circle cx={gleamX} cy={gleamY} r={gleamRadius} color="rgba(255,255,255,0.7)" />
      <Group transform={symbolTransform} opacity={0.55}>
        <Path
          path={symbol}
          color="white"
          style="stroke"
          strokeWidth={Math.max(1, radius * 0.07)}
          strokeCap="round"
          strokeJoin="round"
        />
      </Group>
      {special === 'energy' ? (
        <Circle
          cx={cx}
          cy={cy}
          r={haloRadius}
          color="rgba(255, 209, 102, 0.95)"
          style="stroke"
          strokeWidth={3}
        />
      ) : null}
      {special === 'rainbow' ? (
        <Circle
          cx={cx}
          cy={cy}
          r={haloRadius}
          color="rgba(255, 255, 255, 0.95)"
          style="stroke"
          strokeWidth={3}
        />
      ) : null}
      {locked ? (
        <Circle
          cx={cx}
          cy={cy}
          r={haloRadius}
          color="rgba(248, 245, 255, 0.7)"
          style="stroke"
          strokeWidth={2}
        />
      ) : null}
      {selected ? (
        <Circle
          cx={cx}
          cy={cy}
          r={haloRadius}
          color={tone.mid}
          style="stroke"
          strokeWidth={Math.max(3, radius * 0.15)}
        />
      ) : null}
    </Group>
  );
});
