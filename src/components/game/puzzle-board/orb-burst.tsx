import { Circle, Group } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

export function OrbBurst({
  x,
  y,
  radius,
  color,
  progress,
}: {
  x: number;
  y: number;
  radius: number;
  color: string;
  progress: SharedValue<number>;
}) {
  return (
    <Group>
      {[0, 1, 2, 3].map((index) => (
        <Spark
          key={index}
          index={index}
          x={x}
          y={y}
          radius={radius}
          color={color}
          progress={progress}
        />
      ))}
    </Group>
  );
}

function Spark({
  index,
  x,
  y,
  radius,
  color,
  progress,
}: {
  index: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  progress: SharedValue<number>;
}) {
  const angle = Math.PI * (index / 2 + 0.25);
  const cx = useDerivedValue(() => x + Math.cos(angle) * radius * (0.4 + progress.value * 1.3));
  const cy = useDerivedValue(() => y + Math.sin(angle) * radius * (0.4 + progress.value * 1.3));
  const r = useDerivedValue(() => radius * 0.13 * (1 - progress.value));
  return <Circle cx={cx} cy={cy} r={r} color={color} />;
}
