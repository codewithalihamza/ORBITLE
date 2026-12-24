import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { View } from 'react-native';

import type { CoinMarkProps } from './coin-mark-skia';

export type { CoinMarkProps };

export function CoinMark(props: CoinMarkProps) {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/components/art/coin-mark-skia')}
      componentProps={props}
      opts={{
        locateFile: (file) => `/${file}`,
      }}
      fallback={<View style={{ width: props.size, height: props.size }} />}
    />
  );
}
