import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { View } from 'react-native';

import type { OrbCanvasProps } from './orb-canvas-skia';

export type { OrbCanvasProps };

export function OrbCanvas(props: OrbCanvasProps) {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/components/art/orb-canvas-skia')}
      componentProps={props}
      opts={{
        locateFile: (file) => `/${file}`,
      }}
      fallback={<View style={{ width: props.size, height: props.size }} />}
    />
  );
}
