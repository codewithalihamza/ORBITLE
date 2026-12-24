import { useWindowDimensions } from 'react-native';

import { spacing } from '@/theme';

export function useBoardSize(): number {
  const { width, height } = useWindowDimensions();
  const horizontal = width - spacing.lg * 2;
  const reservedChrome = height < 700 ? 300 : 340;
  const vertical = Math.max(180, height - reservedChrome);
  return Math.max(180, Math.min(horizontal, vertical, 400));
}
