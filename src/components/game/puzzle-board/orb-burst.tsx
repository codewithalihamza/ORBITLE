import { memo } from 'react';
import { Circle, Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { SpecialOrbKind } from '@/game/types/engine';

const rays = [0, 1, 2, 3, 4, 5].map((i) => ({
  x: Math.cos((i * Math.PI) / 3),
  y: Math.sin((i * Math.PI) / 3),
}));
export const OrbBurst = memo(function OrbBurst({
  x,
  y,
  radius,
  color,
  progress,
  special,
  delay,
  size,
}: {
  x: number;
  y: number;
  radius: number;
  color: string;
  progress: SharedValue<number>;
  special?: SpecialOrbKind;
  delay: number;
  size: number;
}) {
  const spread =
    special === 'galaxy'
      ? size * 0.72
      : special === 'nova'
        ? radius * 3.4
        : special === 'rainbow'
          ? radius * 2.8
          : radius * 1.55;
  const opacity = useDerivedValue(() => {
    const t = (progress.value - delay) / (1 - delay);
    return t < 0 ? 0 : 1 - t * t;
  });
  const transform = useDerivedValue(() => {
    const t = Math.max(0, (progress.value - delay) / (1 - delay));
    return [{ translateX: x }, { translateY: y }, { scale: 0.15 + 0.85 * t * (2 - t) }];
  });
  return (
    <Group opacity={opacity} transform={transform}>
      {special === 'lightning' ? (
        <>
          <RoundedRect x={-size} y={-2} width={size * 2} height={4} r={2} color="#e6ffff" />
          <RoundedRect x={-2} y={-size} width={4} height={size * 2} r={2} color="#e6ffff" />
        </>
      ) : null}
      <Circle
        cx={0}
        cy={0}
        r={spread * 0.83}
        color={color}
        style="stroke"
        strokeWidth={special ? 3 : 1.3}
      />
      {special ? (
        <Circle cx={0} cy={0} r={spread * 0.59} color="#fff4c2" style="stroke" strokeWidth={1.6} />
      ) : null}
      {rays.map((v, i) => (
        <Circle
          key={i}
          cx={v.x * spread}
          cy={v.y * spread}
          color={i % 2 ? color : 'white'}
          r={radius * (i % 2 ? 0.14 : 0.085)}
        />
      ))}
    </Group>
  );
});
