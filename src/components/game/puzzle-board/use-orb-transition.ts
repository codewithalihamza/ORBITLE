/* eslint-disable react-hooks/immutability -- Reanimated shared values are updated from layout effects here. */
import { useCallback, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { Easing, runOnJS, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { cellCenter, type GridLayout } from '@/game/engine/grid-layout';
import { usePuzzleStore } from '@/store/puzzle-store';
import type { Board, CellPosition, OrbColor } from '@/game/types';

export type OrbSprite = {
  id: string;
  color: OrbColor;
  row: number;
  col: number;
  locked: boolean;
  special?: 'energy' | 'rainbow';
};

export type TransitionSnapshot = Record<
  string,
  {
    x: number;
    y: number;
    opacity: number;
    scale: number;
  }
>;

function collectSprites(board: Board): OrbSprite[] {
  const sprites: OrbSprite[] = [];

  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const cell = board.cells[row]?.[col];
      const orb = cell?.orb;
      if (!orb) {
        continue;
      }
      sprites.push({
        id: orb.id,
        color: orb.color,
        row,
        col,
        locked: Boolean(cell?.locked),
        special: orb.special,
      });
    }
  }

  return sprites;
}

function snapshotFromBoard(board: Board, layout: GridLayout): TransitionSnapshot {
  const snapshot: TransitionSnapshot = {};
  for (const sprite of collectSprites(board)) {
    const center = cellCenter(layout, { row: sprite.row, col: sprite.col });
    snapshot[sprite.id] = {
      x: center.x,
      y: center.y,
      opacity: 1,
      scale: 1,
    };
  }
  return snapshot;
}

export function useOrbTransition(board: Board, layout: GridLayout, reducedMotion: boolean) {
  const sprites = useMemo(() => collectSprites(board), [board]);
  const [burstSprites, setBurstSprites] = useState<OrbSprite[]>([]);
  const progress = useSharedValue(1);
  const fromSnapshot = useSharedValue<TransitionSnapshot>({});
  const toSnapshot = useSharedValue<TransitionSnapshot>({});
  const poppingIds = useSharedValue<string[]>([]);
  const popProgress = useSharedValue(1);
  const previousBoard = useRef(board);

  const syncStatic = useCallback(() => {
    const snapshot = snapshotFromBoard(board, layout);
    fromSnapshot.value = snapshot;
    toSnapshot.value = snapshot;
    progress.value = 1;
    popProgress.value = 1;
    poppingIds.value = [];
    setBurstSprites([]);
  }, [board, fromSnapshot, layout, popProgress, poppingIds, progress, toSnapshot]);

  const clearBurst = useCallback(() => {
    setBurstSprites([]);
  }, []);

  const previousLayout = useRef(layout);
  const finishTransition = useCallback(() => {
    if (usePuzzleStore.getState().gameState?.board === board)
      usePuzzleStore.getState().setResolvingMove(false);
  }, [board]);

  useLayoutEffect(() => {
    if (reducedMotion || previousLayout.current !== layout) {
      syncStatic();
      previousBoard.current = board;
      previousLayout.current = layout;
      finishTransition();
      return;
    }

    const previous = previousBoard.current;
    if (previous === board) {
      syncStatic();
      return;
    }

    const previousSprites = collectSprites(previous);
    const nextSprites = collectSprites(board);
    const previousIds = new Set(previousSprites.map((sprite) => sprite.id));
    const nextIds = new Set(nextSprites.map((sprite) => sprite.id));

    const removed = previousSprites.filter((sprite) => !nextIds.has(sprite.id));
    const from = snapshotFromBoard(previous, layout);
    const to = snapshotFromBoard(board, layout);

    for (const sprite of nextSprites) {
      if (!previousIds.has(sprite.id)) {
        const target = cellCenter(layout, { row: sprite.row, col: sprite.col });
        from[sprite.id] = {
          x: target.x,
          y: layout.originY - layout.cellSize * (board.rows - sprite.row),
          opacity: 0,
          scale: 0.85,
        };
      }
    }

    fromSnapshot.value = from;
    toSnapshot.value = to;
    progress.value = 0;
    poppingIds.value = removed.map((sprite) => sprite.id);
    popProgress.value = 0;
    setBurstSprites(removed);

    progress.value = withDelay(
      removed.length ? 140 : 0,
      withTiming(
        1,
        {
          duration: 240,
          easing: Easing.out(Easing.back(1.08)),
        },
        (finished) => {
          if (finished) runOnJS(finishTransition)();
        },
      ),
    );
    popProgress.value = withDelay(
      20,
      withTiming(1, { duration: 140, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(clearBurst)();
      }),
    );

    previousBoard.current = board;
  }, [
    board,
    clearBurst,
    finishTransition,
    fromSnapshot,
    layout,
    poppingIds,
    popProgress,
    progress,
    reducedMotion,
    syncStatic,
    toSnapshot,
  ]);

  const activeIds = useMemo(() => new Set(sprites.map((sprite) => sprite.id)), [sprites]);
  const renderSprites = useMemo(
    () => [...sprites, ...burstSprites.filter((sprite) => !activeIds.has(sprite.id))],
    [activeIds, burstSprites, sprites],
  );

  return {
    sprites: renderSprites,
    bursts: reducedMotion ? [] : burstSprites.slice(0, 12),
    progress,
    popProgress,
    poppingIds,
    fromSnapshot,
    toSnapshot,
  };
}

export function cellIsSelected(position: CellPosition, selected: readonly CellPosition[]): boolean {
  return selected.some((cell) => cell.row === position.row && cell.col === position.col);
}
