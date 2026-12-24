import { BlurMask, Canvas, Circle, Group, RadialGradient, vec } from '@shopify/react-native-skia';

import { palette } from '@/theme';

export type OrbitleMarkProps = {
  size: number;
};

const RING_ORBS = [
  { angle: -0.7, ring: 0.34, color: palette.cyan, r: 0.07 },
  { angle: 0.55, ring: 0.34, color: palette.pink, r: 0.065 },
  { angle: 2.3, ring: 0.34, color: palette.yellow, r: 0.06 },
  { angle: -2.4, ring: 0.46, color: palette.violet, r: 0.055 },
  { angle: 1.2, ring: 0.46, color: palette.orange, r: 0.06 },
] as const;

export function OrbitleMark({ size }: OrbitleMarkProps) {
  const cx = size / 2;
  const cy = size / 2;

  return (
    <Canvas opaque={false} style={{ width: size, height: size, backgroundColor: 'transparent' }}>
      <Circle cx={cx} cy={cy} r={size * 0.46} color="rgba(62, 224, 255, 0.18)">
        <BlurMask blur={16} style="normal" />
      </Circle>
      <Circle
        cx={cx}
        cy={cy}
        r={size * 0.46}
        color={palette.violet}
        style="stroke"
        strokeWidth={size * 0.018}
      />
      <Circle
        cx={cx}
        cy={cy}
        r={size * 0.34}
        color={palette.cyan}
        style="stroke"
        strokeWidth={size * 0.02}
      />
      {RING_ORBS.map((orb) => {
        const radius = size * orb.ring;
        return (
          <Group key={`${orb.angle}-${orb.color}`}>
            <Circle
              cx={cx + Math.cos(orb.angle) * radius}
              cy={cy + Math.sin(orb.angle) * radius}
              r={size * orb.r}
              color={orb.color}
            />
            <Circle
              cx={cx + Math.cos(orb.angle) * radius - size * 0.015}
              cy={cy + Math.sin(orb.angle) * radius - size * 0.015}
              r={size * orb.r * 0.32}
              color="rgba(255,255,255,0.7)"
            />
          </Group>
        );
      })}
      <Circle cx={cx} cy={cy} r={size * 0.16}>
        <RadialGradient
          c={vec(cx - size * 0.04, cy - size * 0.05)}
          r={size * 0.2}
          colors={['#FFF4C8', palette.yellow, palette.orange]}
        />
      </Circle>
      <Circle
        cx={cx - size * 0.04}
        cy={cy - size * 0.05}
        r={size * 0.045}
        color="rgba(255,255,255,0.75)"
      />
    </Canvas>
  );
}

export default OrbitleMark;
