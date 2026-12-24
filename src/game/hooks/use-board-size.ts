import { useWindowDimensions } from 'react-native';

import { spacing } from '@/theme';

export function useBoardSize(): number {
  const { width, height } = useWindowDimensions();
  const horizontal = width - spacing.lg * 2;
  const vertical = height * 0.46;
  return Math.max(220, Math.min(horizontal, vertical, 420));
}
