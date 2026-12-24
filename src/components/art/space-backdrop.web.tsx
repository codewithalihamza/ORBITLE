import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { StyleSheet, View } from 'react-native';

import { palette } from '@/theme';

export function SpaceBackdrop() {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/components/art/space-backdrop-skia')}
      opts={{
        locateFile: (file) => `/${file}`,
      }}
      fallback={<View style={[StyleSheet.absoluteFill, { backgroundColor: palette.midnight }]} />}
    />
  );
}
