import { memo } from 'react';
import { BlurMask, Circle, Group, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { TransitionSnapshot } from './use-orb-transition';
import type { OrbTonePaint } from '@/game/themes';
import type { OrbColor as EngineOrbColor } from '@/game/types';

type PuzzleOrbProps = {
  id: string;
  color: EngineOrbColor;
  radius: number;
  clock: SharedValue<number>;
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

function phaseForId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return (hash % 360) * (Math.PI / 180);
}

export const PuzzleOrb = memo(function PuzzleOrb({
  id,
  radius,
  clock,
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
  const phase = phaseForId(id);

  const cx = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const baseX = from && to ? from.x + (to.x - from.x) * mix : (to?.x ?? from?.x ?? 0);
    if (reducedMotion) {
      return baseX;
    }
    const bob = Math.sin(clock.value / 900 + phase) * 2.4;
    return baseX + (selected ? 0 : bob * 0.35);
  });

  const cy = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const baseY = from && to ? from.y + (to.y - from.y) * mix : (to?.y ?? from?.y ?? 0);
    if (reducedMotion) {
      return baseY;
    }
    const bob = Math.sin(clock.value / 760 + phase) * 3.2;
    return baseY + bob;
  });

  const scale = useDerivedValue(() => {
    const from = fromSnapshot.value[id];
    const to = toSnapshot.value[id];
    const mix = motionProgress.value;
    const travelScale = from && to ? from.scale + (to.scale - from.scale) * mix : 1;
    const pulse = reducedMotion ? 1 : 1 + Math.sin(clock.value / 620 + phase) * 0.035;
    const selectedScale = selected ? 1.14 : 1;
    const isPopping = poppingIds.value.includes(id);
    const popScale = isPopping ? 1 - popProgress.value * 0.7 : 1;
    const popFade = isPopping ? 1 - popProgress.value : 1;
    return travelScale * pulse * selectedScale * popScale * popFade;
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
        {!reducedMotion ? <BlurMask blur={10} style="normal" /> : null}
      </Circle>
      <Circle cx={cx} cy={cy} r={drawRadius}>
        <RadialGradient
          c={gradientCenter}
          r={radius * 1.2}
          colors={[tone.core, tone.mid, tone.shade]}
        />
      </Circle>
      <Circle cx={gleamX} cy={gleamY} r={gleamRadius} color="rgba(255,255,255,0.7)" />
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
