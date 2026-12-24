import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { ActivityIndicator, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { palette } from '@/theme';

import type { OrbitBoardCanvasProps } from './orbit-board-canvas';

export type { OrbitBoardCanvasProps };

export function OrbitBoardCanvas(props: OrbitBoardCanvasProps) {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/components/game/orbit-board-canvas')}
      componentProps={props}
      opts={{
        locateFile: (file) => `/${file}`,
      }}
      fallback={
        <View
          style={{
            width: props.size,
            height: props.size,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          <ActivityIndicator color={palette.cyan} />
          <GameText variant="caption" color={palette.textMuted}>
            Loading board renderer…
          </GameText>
        </View>
      }
    />
  );
}
