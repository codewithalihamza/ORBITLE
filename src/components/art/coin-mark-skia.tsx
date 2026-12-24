import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';

import { palette } from '@/theme';

export type CoinMarkProps = {
  size: number;
};

export function CoinMark({ size }: CoinMarkProps) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;

  return (
    <Canvas opaque={false} style={{ width: size, height: size, backgroundColor: 'transparent' }}>
      <Circle cx={cx} cy={cy + 1} r={radius} color={palette.goldDeep} />
      <Circle cx={cx} cy={cy} r={radius}>
        <RadialGradient
          c={vec(cx - radius * 0.3, cy - radius * 0.3)}
          r={radius * 1.3}
          colors={['#FFF3C4', palette.yellow, palette.orange]}
        />
      </Circle>
      <Circle
        cx={cx}
        cy={cy}
        r={radius * 0.62}
        color={palette.goldDeep}
        style="stroke"
        strokeWidth={size * 0.05}
      />
      <Circle
        cx={cx - radius * 0.28}
        cy={cy - radius * 0.3}
        r={radius * 0.16}
        color="rgba(255,255,255,0.7)"
      />
    </Canvas>
  );
}

export default CoinMark;
