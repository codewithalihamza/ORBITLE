import { memo, useMemo } from 'react';
import { Circle, Group, Path, Skia, RadialGradient, vec } from '@shopify/react-native-skia';
import {
  useDerivedValue,
  useAnimatedReaction,
  runOnJS,
  type SharedValue,
} from 'react-native-reanimated';
import { cellCenter, type GridLayout } from '@/game/engine/grid-layout';
import type { Pulse } from '@/game/visual/blast-timing';
import { playFeedback } from '@/services';
import { usePuzzleStore } from '@/store/puzzle-store';

const rays = Array.from({ length: 6 }, (_, i) => ({
  x: Math.cos((i * Math.PI) / 3),
  y: Math.sin((i * Math.PI) / 3),
}));
const spectrum = ['#ff789f', '#ffcf63', '#67fcb2', '#6adfff', '#ba98ff'];
const tint = { lightning: '#80faff', nova: '#ffb044', rainbow: '#ff90dc', galaxy: '#cb93ff' };
function discharge(kind: Pulse['kind']) {
  if (usePuzzleStore.getState().isPaused) return;
  playFeedback(
    kind === 'lightning'
      ? 'booster'
      : kind === 'rainbow'
        ? 'reward'
        : kind === 'galaxy'
          ? 'levelComplete'
          : 'combo',
  );
}

export const PowerPulse = memo(function PowerPulse({
  pulse,
  layout,
  clock,
}: {
  pulse: Pulse;
  layout: GridLayout;
  clock: SharedValue<number>;
}) {
  const { at, kind, charge } = pulse;
  const { x, y } = cellCenter(layout, pulse);
  const color = tint[kind],
    r = layout.orbRadius;
  const extent =
    kind === 'galaxy'
      ? Math.hypot(Math.max(x, layout.size - x), Math.max(y, layout.size - y))
      : kind === 'nova'
        ? layout.cellSize * 1.8
        : r * 2.7;
  const paths = useMemo(() => {
    const lines = Array.from({ length: kind === 'rainbow' ? 5 : 1 }, () => Skia.PathBuilder.Make());
    if (kind === 'lightning') {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const path = lines[0]!.moveTo(0, 0);
        for (let i = 1; i <= 20; i++) {
          const d = (layout.size * i) / 20,
            j = (i % 2 ? 1 : -1) * r * 0.19;
          path.lineTo(dx * d + dy * j, dy * d + dx * j);
        }
      }
    } else if (kind === 'rainbow') {
      pulse.targets.forEach((c, i) => {
        const target = cellCenter(layout, c);
        lines[i % 5]!.moveTo(0, 0).lineTo(target.x - x, target.y - y);
      });
    }
    return lines.map((p) => p.build());
  }, [kind, pulse, layout, x, y, r]);
  useAnimatedReaction(
    () => clock.value >= at,
    (active, previous) => {
      if (active && !previous) runOnJS(discharge)(kind);
    },
    [kind, at],
  );
  const glow = useDerivedValue(() =>
    Math.max(0, Math.min(1, 1 + (clock.value - at) / charge, 1 - (clock.value - at) / 185)),
  );
  const shock = useDerivedValue(() => {
    const t = (clock.value - at) / 255;
    return t < 0 ? 0 : Math.max(0, 1 - t * t);
  });
  const transform = useDerivedValue(() => {
    const t = Math.min(1, Math.max(0, (clock.value - at) / 245));
    return [{ scale: 0.08 + 0.92 * t * (2 - t) }];
  });
  const beam = useDerivedValue(() => Math.min(1, Math.max(0, (clock.value - at) / 90)));
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Group opacity={glow}>
        <Circle cx={0} cy={0} r={r * 2.65}>
          <RadialGradient c={vec(0, 0)} r={r * 2.65} colors={['#ffffff', color, color + '00']} />
        </Circle>
        <Circle cx={0} cy={0} r={r * 1.32} color="white" style="stroke" strokeWidth={2} />
      </Group>
      <Group opacity={shock}>
        {(kind === 'lightning' || kind === 'rainbow') &&
          paths.map((path, i) => (
            <Group key={i}>
              <Path
                path={path}
                end={beam}
                style="stroke"
                strokeWidth={8}
                color={kind === 'rainbow' ? spectrum[i]! : color}
                opacity={0.68}
                strokeJoin="round"
              />
              <Path path={path} end={beam} style="stroke" strokeWidth={2} color="white" />
            </Group>
          ))}
        <Group transform={transform}>
          <Circle cx={0} cy={0} r={extent} color={color} strokeWidth={5} style="stroke" />
          <Circle cx={0} cy={0} r={extent * 0.83} color="#fff4de" strokeWidth={2} style="stroke" />
          {kind === 'galaxy' ? (
            <Circle cx={0} cy={0} r={extent * 0.6} color="#88eaff" style="stroke" strokeWidth={4} />
          ) : null}
        </Group>
      </Group>
    </Group>
  );
});

export const OrbBurst = memo(function OrbBurst({
  x,
  y,
  radius,
  color,
  progress,
  delay,
}: {
  x: number;
  y: number;
  radius: number;
  color: string;
  progress: SharedValue<number>;
  delay: number;
}) {
  const opacity = useDerivedValue(() => {
    const t = (progress.value - delay) / 150;
    return t < 0 ? 0 : Math.max(0, 1 - t * t);
  });
  const transform = useDerivedValue(() => {
    const t = Math.min(1, Math.max(0, (progress.value - delay) / 150));
    return [{ translateX: x }, { translateY: y }, { scale: 0.2 + 0.8 * t * (2 - t) }];
  });
  return (
    <Group opacity={opacity} transform={transform}>
      <Circle cx={0} cy={0} r={radius * 1.26} color={color} style="stroke" strokeWidth={1.3} />
      {rays.map((v, i) => (
        <Circle
          key={i}
          cx={v.x * radius * 1.55}
          cy={v.y * radius * 1.55}
          color={i % 2 ? color : 'white'}
          r={radius * (i % 2 ? 0.14 : 0.085)}
        />
      ))}
    </Group>
  );
});
