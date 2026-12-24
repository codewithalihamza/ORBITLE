import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';

import { orbTones, type OrbTone } from '@/theme';

export type OrbCanvasProps = {
  size: number;
  tone: OrbTone;
};

export function OrbCanvas({ size, tone }: OrbCanvasProps) {
  const colors = orbTones[tone];
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;

  return (
    <Canvas opaque={false} style={{ width: size, height: size, backgroundColor: 'transparent' }}>
      <Circle cx={cx} cy={cy} r={radius * 1.42} color={colors.glow} />
      <Circle cx={cx} cy={cy} r={radius * 1.22} color={colors.glow} />
      <Circle cx={cx} cy={cy + radius * 0.12} r={radius} color={colors.shade} />
      <Circle cx={cx} cy={cy} r={radius}>
        <RadialGradient
          c={vec(cx - radius * 0.28, cy - radius * 0.32)}
          r={radius * 1.25}
          colors={[colors.core, colors.mid, colors.shade]}
        />
      </Circle>
      <Circle
        cx={cx - radius * 0.28}
        cy={cy - radius * 0.3}
        r={radius * 0.22}
        color="rgba(255,255,255,0.72)"
      />
      <Circle
        cx={cx + radius * 0.18}
        cy={cy + radius * 0.22}
        r={radius * 0.08}
        color="rgba(255,255,255,0.28)"
      />
    </Canvas>
  );
}

export default OrbCanvas;
