import {
  BlurMask,
  Canvas,
  Circle,
  Fill,
  LinearGradient,
  RadialGradient,
  vec,
} from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { palette } from '@/theme';

const STARS = Array.from({ length: 42 }, (_, index) => ({
  x: ((index * 73) % 100) / 100,
  y: ((index * 47 + 13) % 100) / 100,
  r: 0.7 + (index % 4) * 0.45,
  opacity: 0.25 + (index % 5) * 0.12,
}));

export function SpaceBackdrop() {
  const { width, height } = useWindowDimensions();

  return (
    <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Fill>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(width, height)}
          colors={['#1A0F48', palette.midnight, '#050414']}
        />
      </Fill>
      <Circle cx={width * 0.18} cy={height * 0.16} r={width * 0.42} color="rgba(91, 63, 212, 0.28)">
        <BlurMask blur={28} style="normal" />
      </Circle>
      <Circle
        cx={width * 0.86}
        cy={height * 0.28}
        r={width * 0.36}
        color="rgba(255, 79, 191, 0.16)"
      >
        <BlurMask blur={32} style="normal" />
      </Circle>
      <Circle cx={width * 0.5} cy={height * 0.78} r={width * 0.5} color="rgba(62, 224, 255, 0.12)">
        <BlurMask blur={36} style="normal" />
      </Circle>
      <Circle cx={width * 0.5} cy={height * 0.22} r={width * 0.55}>
        <RadialGradient
          c={vec(width * 0.5, height * 0.18)}
          r={width * 0.55}
          colors={['rgba(155, 123, 255, 0.22)', 'rgba(12, 8, 40, 0)']}
        />
      </Circle>
      {STARS.map((star, index) => (
        <Circle
          key={`star-${index}`}
          cx={star.x * width}
          cy={star.y * height}
          r={star.r}
          color={`rgba(247, 244, 255, ${star.opacity})`}
        />
      ))}
    </Canvas>
  );
}

export default SpaceBackdrop;
