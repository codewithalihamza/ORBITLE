import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { GameText } from '@/components/ui/game-text';
import { createBoardLayout, ORB_RADIUS, RING_STROKE, ringIndexFromPoint } from '@/game/engine';
import { useSessionStore } from '@/store';
import { orbColors, palette } from '@/theme';

export type OrbitBoardCanvasProps = {
  size: number;
  ringCount: number;
};

export function OrbitBoardCanvas({ size, ringCount }: OrbitBoardCanvasProps) {
  const focusedRing = useSessionStore((state) => state.focusedRing);
  const setFocusedRing = useSessionStore((state) => state.setFocusedRing);
  const layout = createBoardLayout(size, ringCount);

  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (event) => {
      setFocusedRing(ringIndexFromPoint(event.x, event.y, layout));
    },
    onUpdate: (event) => {
      setFocusedRing(ringIndexFromPoint(event.x, event.y, layout));
    },
    onFinalize: () => {
      setFocusedRing(null);
    },
  });

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <GestureDetector gesture={pan}>
        <View style={{ width: size, height: size }}>
          <Canvas style={{ width: size, height: size }}>
            <Circle cx={layout.center} cy={layout.center} r={layout.center} color={palette.deep} />
            <Circle
              cx={layout.center}
              cy={layout.center}
              r={layout.coreRadius}
              color={palette.gold}
            />
            <Circle
              cx={layout.center}
              cy={layout.center}
              r={layout.coreRadius * 0.55}
              color={palette.coral}
            />
            {layout.ringRadii.map((radius, index) => {
              const focused = focusedRing === index;
              const orbAngle = -Math.PI / 2 + index * 0.7;
              const orbX = layout.center + Math.cos(orbAngle) * radius;
              const orbY = layout.center + Math.sin(orbAngle) * radius;
              const orbColor = orbColors[index % orbColors.length] ?? palette.cyan;

              return (
                <Group key={`ring-${index}`}>
                  <Circle
                    cx={layout.center}
                    cy={layout.center}
                    r={radius}
                    color={focused ? palette.cyan : palette.line}
                    style="stroke"
                    strokeWidth={focused ? RING_STROKE + 2 : RING_STROKE}
                  />
                  <Circle cx={orbX} cy={orbY} r={ORB_RADIUS} color={orbColor} />
                </Group>
              );
            })}
          </Canvas>
        </View>
      </GestureDetector>
      <GameText variant="caption" color={palette.textMuted} align="center" style={styles.hint}>
        {focusedRing === null ? 'Touch a ring to focus it.' : `Ring ${focusedRing + 1} is focused.`}
      </GameText>
    </View>
  );
}

export default OrbitBoardCanvas;

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    gap: 12,
  },
  hint: {
    marginTop: 8,
  },
});
