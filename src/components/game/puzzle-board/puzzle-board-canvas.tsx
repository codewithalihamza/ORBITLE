import { Markers } from './markers';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group, Path, RoundedRect, Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { runOnJS, useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { PowerPulse, OrbBurst } from './orb-burst';
import { PuzzleOrb } from './puzzle-orb';
import { useOrbTransition } from './use-orb-transition';
import { isSelectableCell } from '@/game/engine/board';
import {
  cellCenter,
  createGridLayout,
  pointToCell,
  traceGridSegment,
} from '@/game/engine/grid-layout';
import { COMBO_CHAIN_LENGTH } from '@/game/feedback';
import { getOrbTheme } from '@/game/themes';
import { playFeedback } from '@/services';
import { useProgressStore, usePuzzleStore, useSelectionStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';
import type { CellPosition } from '@/game/types';

export type PuzzleBoardCanvasProps = {
  size: number;
};

function PuzzleBoardCanvasComponent({ size }: PuzzleBoardCanvasProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const gameState = usePuzzleStore((state) => state.gameState);
  const tryExtendSelection = useSelectionStore((state) => state.tryExtend);
  const clearSelection = useSelectionStore((state) => state.clear);
  const commitSelection = usePuzzleStore((state) => state.commitSelection);
  const isPaused = usePuzzleStore((state) => state.isPaused);
  const isResolvingMove = usePuzzleStore((state) => state.isResolvingMove);
  const targetingBooster = usePuzzleStore((state) => state.targetingBooster);
  const applyTargetedBooster = usePuzzleStore((state) => state.applyTargetedBooster);
  const boosters = useProgressStore((state) => state.boosters);
  const selectedThemeId = useProgressStore((state) => state.selectedThemeId);
  const theme = getOrbTheme(selectedThemeId);

  const layout = useMemo(
    () => createGridLayout(size, gameState?.board.rows, gameState?.board.cols),
    [gameState?.board.cols, gameState?.board.rows, size],
  );
  const board = gameState?.board;
  const strokeColor = useSharedValue<string>(palette.cyan);
  const layoutMetrics = useSharedValue({
    originX: layout.originX,
    originY: layout.originY,
    cellSize: layout.cellSize,
    rows: layout.rows,
    cols: layout.cols,
  });
  const selectionShared = useSharedValue<CellPosition[]>([]);
  const lastPointerCell = useSharedValue<CellPosition | null>(null);
  const lastPointerPoint = useSharedValue<{ x: number; y: number } | null>(null);
  const pointerX = useSharedValue(0);
  const pointerY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  useEffect(() => {
    layoutMetrics.value = {
      originX: layout.originX,
      originY: layout.originY,
      cellSize: layout.cellSize,
      rows: layout.rows,
      cols: layout.cols,
    };
  }, [layout, layoutMetrics]);

  useEffect(
    () =>
      useSelectionStore.subscribe(({ connection }) => {
        selectionShared.value = connection.cells;
        strokeColor.value = connection.color ? theme.tones[connection.color].mid : palette.cyan;
      }),
    [selectionShared, strokeColor, theme],
  );

  useEffect(() => {
    clearSelection();
  }, [board, clearSelection]);

  useEffect(() => () => clearSelection(), [clearSelection]);

  useEffect(() => {
    if (isPaused || targetingBooster) {
      clearSelection();
      isDragging.value = false;
    }
  }, [clearSelection, isDragging, isPaused, selectionShared, targetingBooster]);

  const transition = useOrbTransition(board ?? EMPTY_BOARD, layout, reducedMotion);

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
      const live = usePuzzleStore.getState();
      if (live.isPaused || live.isResolvingMove || live.gameState?.board !== board) return;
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
            if (reducedMotion || !result.events?.length) playFeedback('booster');
          } else {
            playFeedback('invalid');
          }
        }
        return;
      }
      clearSelection();
      if (cell && isSelectableCell(board.cells[cell.row]?.[cell.col])) {
        tryExtendSelection(board, cell);
        playFeedback('orbSelect');
      }
    },
    [
      reducedMotion,
      applyTargetedBooster,
      board,
      boosters,
      clearSelection,
      gameState?.status,
      isPaused,
      isResolvingMove,
      layout,
      targetingBooster,
      tryExtendSelection,
    ],
  );

  const handleMoveCells = useCallback(
    (cells: CellPosition[]) => {
      const live = usePuzzleStore.getState();
      if (live.isPaused || live.isResolvingMove || live.gameState?.board !== board) return;
      if (
        !board ||
        isPaused ||
        isResolvingMove ||
        targetingBooster ||
        gameState?.status !== 'playing'
      ) {
        return;
      }
      if (tryExtendSelection(board, cells))
        playFeedback('connection', useSelectionStore.getState().connection.cells.length);
    },
    [board, gameState?.status, isPaused, isResolvingMove, targetingBooster, tryExtendSelection],
  );

  const handleFinalize = useCallback(
    (canceled: boolean) => {
      if (
        canceled ||
        usePuzzleStore.getState().isPaused ||
        usePuzzleStore.getState().gameState?.board !== board
      ) {
        clearSelection();
        return;
      }
      if (useSelectionStore.getState().connection.cells.length === 0) return;
      if (!board || isPaused || isResolvingMove || gameState?.status !== 'playing') {
        clearSelection();
        return;
      }
      if (targetingBooster) {
        clearSelection();
        return;
      }
      const result = commitSelection(useSelectionStore.getState().connection);
      clearSelection();
      if (result?.accepted) {
        if (!reducedMotion && result.events?.length) return;
        if (result.state.blasts || result.removedCount >= COMBO_CHAIN_LENGTH) {
          playFeedback('combo', result.state.blasts ?? 0);
        } else {
          playFeedback('moveSuccess');
        }
      } else if (result && !result.accepted) {
        playFeedback('invalid');
      }
    },
    [
      board,
      clearSelection,
      reducedMotion,
      commitSelection,
      gameState?.status,
      isPaused,
      isResolvingMove,
      targetingBooster,
    ],
  );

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
      lastPointerPoint.value = { x: event.x, y: event.y };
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
      const previous = lastPointerPoint.value;
      lastPointerPoint.value = { x: event.x, y: event.y };
      const cells = traceGridSegment(
        layoutMetrics.value,
        previous?.x ?? event.x,
        previous?.y ?? event.y,
        event.x,
        event.y,
      );
      const last = lastPointerCell.value;
      const visited = cells.filter(
        (cell, index) => index !== 0 || !last || cell.row !== last.row || cell.col !== last.col,
      );
      if (visited.length > 0) {
        lastPointerCell.value = visited[visited.length - 1] ?? null;
        runOnJS(handleMoveCells)(visited);
      }
    },
    onFinalize: (event) => {
      isDragging.set(false);
      lastPointerCell.value = null;
      lastPointerPoint.value = null;
      runOnJS(handleFinalize)(event.canceled);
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

            <Path
              path={connectionPath}
              style="stroke"
              strokeWidth={layout.cellSize * 0.11}
              color={strokeColor}
              strokeCap="round"
              strokeJoin="round"
              opacity={0.92}
            />
            {transition.bursts.map((sprite, index) => {
              const center = cellCenter(layout, sprite);
              return (
                <OrbBurst
                  key={`burst-${sprite.id}`}
                  delay={transition.timing?.popAt[sprite.id] ?? index * 2}
                  x={center.x}
                  y={center.y}
                  radius={layout.orbRadius}
                  color={theme.tones[sprite.color].core}
                  progress={transition.popProgress}
                />
              );
            })}
            {transition.sprites.map((sprite) => {
              return (
                <PuzzleOrb
                  key={sprite.id}
                  id={sprite.id}
                  color={sprite.color}
                  radius={layout.orbRadius}
                  motionProgress={transition.progress}
                  popProgress={transition.popProgress}
                  popping={!transition.activeIds.has(sprite.id)}
                  popAt={transition.timing?.popAt[sprite.id] ?? 0}
                  fromSnapshot={transition.fromSnapshot}
                  toSnapshot={transition.toSnapshot}

                  locked={sprite.locked}
                  special={sprite.special}
                  tone={theme.tones[sprite.color]}
                />
              );
            })}
            {transition.timing?.pulses.map((pulse, i) => (
              <PowerPulse key={i} pulse={pulse} layout={layout} clock={transition.popProgress} />
            ))}
            <SelectionRings layout={layout} />
          </Canvas>
          <Markers
            board={board}
            settling={isResolvingMove}
            layout={layout}
            busy={isPaused || isResolvingMove || !!targetingBooster}
          />
        </View>
      </GestureDetector>
    </View>
  );
}

function SelectionRings({ layout }: { layout: ReturnType<typeof createGridLayout> }) {
  const cells = useSelectionStore((s) => s.connection.cells);
  return (
    <Group>
      {cells.map((c) => {
        const { x, y } = cellCenter(layout, c);
        return (
          <Circle
            key={c.row * layout.cols + c.col}
            cx={x}
            cy={y}
            r={layout.orbRadius * 1.12}
            color="#ffffdc"
            style="stroke"
            strokeWidth={2.6}
          />
        );
      })}
    </Group>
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

const EMPTY_BOARD = createEmptyFallbackBoard();
export const PuzzleBoardCanvas = memo(PuzzleBoardCanvasComponent);

const styles = StyleSheet.create({
  shell: {
    alignSelf: 'center',
    borderRadius: 24,
    overflow: 'hidden',
  },
});

export default PuzzleBoardCanvas;
