import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { View } from 'react-native';

import type { OrbitleMarkProps } from './orbitle-mark-skia';

export type { OrbitleMarkProps };

export function OrbitleMark(props: OrbitleMarkProps) {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/components/art/orbitle-mark-skia')}
      componentProps={props}
      opts={{
        locateFile: (file) => `/${file}`,
      }}
      fallback={<View style={{ width: props.size, height: props.size }} />}
    />
  );
}
