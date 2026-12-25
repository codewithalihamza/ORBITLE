import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme';

export function useBoardSize(): number {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const horizontal = width - insets.left - insets.right - spacing.lg * 2;
  const safeHeight = height - insets.top - insets.bottom;
  const reservedChrome = safeHeight < 700 ? 300 : 340;
  const vertical = safeHeight - reservedChrome;
  return Math.max(1, Math.min(horizontal, vertical, 400));
}
