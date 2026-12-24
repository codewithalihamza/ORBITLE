import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { ActivityIndicator, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { palette } from '@/theme';

import type { PuzzleBoardCanvasProps } from './puzzle-board/puzzle-board-canvas';

export type { PuzzleBoardCanvasProps };

export function PuzzleBoardCanvas(props: PuzzleBoardCanvasProps) {
  return (
    <WithSkiaWeb
      getComponent={() => import('@/components/game/puzzle-board/puzzle-board-canvas')}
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
            Loading puzzle board…
          </GameText>
        </View>
      }
    />
  );
}
