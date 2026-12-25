import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Group, Path, RoundedRect, Skia, useClock } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { runOnJS, useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { PuzzleOrb } from './puzzle-orb';
import { cellIsSelected, useOrbTransition } from './use-orb-transition';
import { isSelectableCell } from '@/game/engine/board';
import { createGridLayout, pointToCell } from '@/game/engine/grid-layout';
import { COMBO_CHAIN_LENGTH } from '@/game/feedback';
import { getOrbTheme } from '@/game/themes';
import { playFeedback } from '@/services';
import { useProgressStore, usePuzzleStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';
import type { CellPosition } from '@/game/types';

export type PuzzleBoardCanvasProps = {
  size: number;
};

function PuzzleBoardCanvasComponent({ size }: PuzzleBoardCanvasProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const gameState = usePuzzleStore((state) => state.gameState);
  const tryExtendSelection = usePuzzleStore((state) => state.tryExtendSelection);
  const clearSelection = usePuzzleStore((state) => state.clearSelection);
  const commitSelection = usePuzzleStore((state) => state.commitSelection);
  const setResolvingMove = usePuzzleStore((state) => state.setResolvingMove);
  const isPaused = usePuzzleStore((state) => state.isPaused);
  const isResolvingMove = usePuzzleStore((state) => state.isResolvingMove);
  const targetingBooster = usePuzzleStore((state) => state.targetingBooster);
  const applyTargetedBooster = usePuzzleStore((state) => state.applyTargetedBooster);
  const consumeBooster = useProgressStore((state) => state.consumeBooster);
  const boosters = useProgressStore((state) => state.boosters);
  const selectedThemeId = useProgressStore((state) => state.selectedThemeId);
  const theme = getOrbTheme(selectedThemeId);

  const layout = useMemo(
    () => createGridLayout(size, gameState?.board.rows, gameState?.board.cols),
    [gameState?.board.cols, gameState?.board.rows, size],
  );
  const board = gameState?.board;
  const selectedCells = useMemo(
    () => gameState?.selectedConnection.cells ?? [],
    [gameState?.selectedConnection.cells],
  );
  const connectionColor = gameState?.selectedConnection.color;

  const layoutMetrics = useSharedValue({
    originX: layout.originX,
    originY: layout.originY,
    cellSize: layout.cellSize,
    rows: layout.rows,
    cols: layout.cols,
  });
  const selectionShared = useSharedValue<CellPosition[]>([]);
  const lastPointerCell = useSharedValue<CellPosition | null>(null);
  const pointerX = useSharedValue(0);
  const pointerY = useSharedValue(0);
  const isDragging = useSharedValue(false);
  const clock = useClock();
  const resolveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    layoutMetrics.value = {
      originX: layout.originX,
      originY: layout.originY,
      cellSize: layout.cellSize,
      rows: layout.rows,
      cols: layout.cols,
    };
  }, [layout, layoutMetrics]);

  useEffect(() => {
    selectionShared.value = selectedCells.map((cell) => ({ row: cell.row, col: cell.col }));
  }, [selectedCells, selectionShared]);

  useEffect(() => {
    return () => {
      if (resolveTimer.current) {
        clearTimeout(resolveTimer.current);
      }
    };
  }, []);

  const transition = useOrbTransition(board ?? createEmptyFallbackBoard(), layout, reducedMotion);

  const strokeColor = useMemo(() => {
    if (!connectionColor) {
      return palette.cyan;
    }
    return theme.tones[connectionColor].mid;
  }, [connectionColor, theme]);

  const connectionPath = useDerivedValue(() => {
    'worklet';
    const builder = Skia.PathBuilder.Make();
    const cells = selectionShared.value;
    const { originX, originY, cellSize } = layoutMetrics.value;
    if (cells.length === 0) {
      return builder.build();
    }

    const first = cells[0];
    if (!first) {
      return builder.build();
    }

    builder.moveTo(originX + (first.col + 0.5) * cellSize, originY + (first.row + 0.5) * cellSize);

    for (let index = 1; index < cells.length; index += 1) {
      const cell = cells[index];
      if (!cell) {
        continue;
      }
      builder.lineTo(originX + (cell.col + 0.5) * cellSize, originY + (cell.row + 0.5) * cellSize);
    }

    if (isDragging.value) {
      builder.lineTo(pointerX.value, pointerY.value);
    }

    return builder.build();
  });

  const handleBegin = useCallback(
    (x: number, y: number) => {
      if (!board || isPaused || isResolvingMove || gameState?.status !== 'playing') {
        return;
      }
      const cell = pointToCell(layout, x, y);
      if (targetingBooster) {
        if ((boosters[targetingBooster] ?? 0) <= 0) {
          playFeedback('invalid');
          return;
        }
        if (cell && isSelectableCell(board.cells[cell.row]?.[cell.col])) {
          const result = applyTargetedBooster(cell);
          if (result?.accepted) {
            consumeBooster(targetingBooster);
            playFeedback('booster');
          } else {
            playFeedback('invalid');
          }
        }
        return;
      }
      clearSelection();
      if (cell && isSelectableCell(board.cells[cell.row]?.[cell.col])) {
        tryExtendSelection(cell);
        playFeedback('orbSelect');
      }
    },
    [
      applyTargetedBooster,
      board,
      boosters,
      clearSelection,
      consumeBooster,
      gameState?.status,
      isPaused,
      isResolvingMove,
      layout,
      targetingBooster,
      tryExtendSelection,
    ],
  );

  const handleMove = useCallback(
    (x: number, y: number) => {
      if (
        !board ||
        isPaused ||
        isResolvingMove ||
        targetingBooster ||
        gameState?.status !== 'playing'
      ) {
        return;
      }
      const cell = pointToCell(layout, x, y);
      if (cell && isSelectableCell(board.cells[cell.row]?.[cell.col])) {
        const previousLength =
          usePuzzleStore.getState().gameState?.selectedConnection.cells.length ?? 0;
        tryExtendSelection(cell);
        const nextLength =
          usePuzzleStore.getState().gameState?.selectedConnection.cells.length ?? 0;
        if (nextLength > previousLength) {
          playFeedback('connection', nextLength);
        }
      }
    },
    [
      board,
      gameState?.status,
      isPaused,
      isResolvingMove,
      layout,
      targetingBooster,
      tryExtendSelection,
    ],
  );

  const handleFinalize = useCallback(() => {
    if (!board || isPaused || isResolvingMove || gameState?.status !== 'playing') {
      clearSelection();
      return;
    }
    if (targetingBooster) {
      return;
    }
    const result = commitSelection();
    if (result?.accepted) {
      setResolvingMove(true);
      if (result.removedCount >= COMBO_CHAIN_LENGTH) {
        playFeedback('combo');
      } else {
        playFeedback('moveSuccess');
      }
    } else if (result && !result.accepted) {
      playFeedback('invalid');
    }
    const waitMs = result?.accepted ? 340 : 0;
    if (resolveTimer.current) {
      clearTimeout(resolveTimer.current);
    }
    resolveTimer.current = globalThis.setTimeout(() => {
      setResolvingMove(false);
      resolveTimer.current = null;
    }, waitMs);
  }, [
    board,
    clearSelection,
    commitSelection,
    gameState?.status,
    isPaused,
    isResolvingMove,
    setResolvingMove,
    targetingBooster,
  ]);

  const cellTiles = useMemo(() => {
    if (!board) {
      return [];
    }
    const tiles = [];
    for (let row = 0; row < board.rows; row += 1) {
      for (let col = 0; col < board.cols; col += 1) {
        const x = layout.originX + col * layout.cellSize;
        const y = layout.originY + row * layout.cellSize;
        const cell = board.cells[row]?.[col];
        tiles.push(
          <RoundedRect
            key={`cell-${row}-${col}`}
            x={x + 2}
            y={y + 2}
            width={layout.cellSize - 4}
            height={layout.cellSize - 4}
            r={layout.cellSize * 0.22}
            color={
              cell?.obstacle
                ? 'rgba(8, 6, 24, 0.92)'
                : cell?.locked
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(255,255,255,0.03)'
            }
          />,
        );
      }
    }
    return tiles;
  }, [board, layout.cellSize, layout.originX, layout.originY]);

  const pan = usePanGesture({
    enabled: Boolean(board) && !isPaused && !isResolvingMove && gameState?.status === 'playing',
    minDistance: 0,
    onBegin: (event) => {
      isDragging.set(true);
      pointerX.set(event.x);
      pointerY.set(event.y);
      const metrics = layoutMetrics.value;
      const col = Math.floor((event.x - metrics.originX) / metrics.cellSize);
      const row = Math.floor((event.y - metrics.originY) / metrics.cellSize);
      lastPointerCell.value =
        row >= 0 && col >= 0 && row < metrics.rows && col < metrics.cols ? { row, col } : null;
      runOnJS(handleBegin)(event.x, event.y);
    },
    onUpdate: (event) => {
      pointerX.set(event.x);
      pointerY.set(event.y);
      const metrics = layoutMetrics.value;
      const col = Math.floor((event.x - metrics.originX) / metrics.cellSize);
      const row = Math.floor((event.y - metrics.originY) / metrics.cellSize);
      if (row < 0 || col < 0 || row >= metrics.rows || col >= metrics.cols) {
        lastPointerCell.value = null;
        return;
      }
      const previous = lastPointerCell.value;
      if (!previous || previous.row !== row || previous.col !== col) {
        lastPointerCell.value = { row, col };
        runOnJS(handleMove)(event.x, event.y);
      }
    },
    onFinalize: () => {
      isDragging.set(false);
      lastPointerCell.value = null;
      runOnJS(handleFinalize)();
    },
  });

  if (!board || !gameState) {
    return <View style={[styles.shell, { width: size, height: size }]} />;
  }

  return (
    <View style={[styles.shell, { width: size, height: size }]}>
      <GestureDetector gesture={pan}>
        <View style={{ width: size, height: size }}>
          <Canvas style={{ width: size, height: size }}>
            <RoundedRect
              x={layout.originX - 6}
              y={layout.originY - 6}
              width={layout.gridWidth + 12}
              height={layout.gridHeight + 12}
              r={22}
              color={palette.deep}
            />
            <Group>{cellTiles}</Group>
            {selectedCells.length > 0 ? (
              <Path
                path={connectionPath}
                style="stroke"
                strokeWidth={layout.cellSize * 0.11}
                color={strokeColor}
                strokeCap="round"
                strokeJoin="round"
                opacity={0.92}
              />
            ) : null}
            {transition.sprites.map((sprite) => {
              const selected = cellIsSelected({ row: sprite.row, col: sprite.col }, selectedCells);
              return (
                <PuzzleOrb
                  key={sprite.id}
                  id={sprite.id}
                  color={sprite.color}
                  radius={layout.orbRadius}
                  clock={clock}
                  motionProgress={transition.progress}
                  popProgress={transition.popProgress}
                  poppingIds={transition.poppingIds}
                  fromSnapshot={transition.fromSnapshot}
                  toSnapshot={transition.toSnapshot}
                  selected={selected}
                  reducedMotion={reducedMotion}
                  locked={sprite.locked}
                  special={sprite.special}
                  tone={theme.tones[sprite.color]}
                />
              );
            })}
          </Canvas>
        </View>
      </GestureDetector>
    </View>
  );
}

function createEmptyFallbackBoard() {
  return {
    rows: 7,
    cols: 7,
    nextOrbId: 1,
    cells: Array.from({ length: 7 }, (_, row) =>
      Array.from({ length: 7 }, (_, col) => ({
        row,
        col,
        orb: null,
        obstacle: false,
        locked: false,
        lockHits: 0,
      })),
    ),
  };
}

export const PuzzleBoardCanvas = memo(PuzzleBoardCanvasComponent);

const styles = StyleSheet.create({
  shell: {
    alignSelf: 'center',
    borderRadius: 24,
    overflow: 'hidden',
  },
});

export default PuzzleBoardCanvas;
