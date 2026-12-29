/* eslint-disable react-hooks/immutability -- Reanimated shared values are updated from layout effects here. */
import { useCallback, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { Easing, runOnJS, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { cellCenter, type GridLayout } from '@/game/engine/grid-layout';
import { usePuzzleStore } from '@/store/puzzle-store';
import type { Board, OrbColor } from '@/game/types';

export type OrbSprite = {
  id: string;
  color: OrbColor;
  row: number;
  col: number;
  locked: boolean;
  special?: import('@/game/types/engine').SpecialOrbKind;
};

export type TransitionSnapshot = Record<
  string,
  {
    x: number;
    y: number;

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

function snapshotFromBoard(sprites: OrbSprite[], layout: GridLayout): TransitionSnapshot {
  const snapshot: TransitionSnapshot = {};
  for (const sprite of sprites) {
    const center = cellCenter(layout, { row: sprite.row, col: sprite.col });
    snapshot[sprite.id] = {
      x: center.x,
      y: center.y,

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

  const popProgress = useSharedValue(0);
  const timing = usePuzzleStore((s) => s.moveFeedback?.timing);
  const refill = timing?.refill ?? 165;

  const previousBoard = useRef(board);

  const syncStatic = useCallback(() => {
    const snapshot = snapshotFromBoard(sprites, layout);
    fromSnapshot.value = snapshot;
    toSnapshot.value = snapshot;
    progress.value = 1;
    popProgress.value = 1;

    setBurstSprites([]);
  }, [fromSnapshot, layout, popProgress, sprites, progress, toSnapshot]);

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
      finishTransition();
      syncStatic();
      return;
    }

    const previousSprites = collectSprites(previous);
    const nextSprites = sprites;
    const previousIds = new Set(previousSprites.map((sprite) => sprite.id));
    const nextIds = new Set(nextSprites.map((sprite) => sprite.id));

    const removed = previousSprites.filter((sprite) => !nextIds.has(sprite.id));
    const from = snapshotFromBoard(previousSprites, layout);
    const to = snapshotFromBoard(sprites, layout);

    for (const sprite of nextSprites) {
      if (!previousIds.has(sprite.id)) {
        const target = cellCenter(layout, { row: sprite.row, col: sprite.col });
        from[sprite.id] = {
          x: target.x,
          y: layout.originY - layout.cellSize * (board.rows - sprite.row),

          scale: 0.02,
        };
      }
    }

    fromSnapshot.value = from;
    toSnapshot.value = to;
    progress.value = 0;

    popProgress.value = 0;
    setBurstSprites(removed);

    progress.value = withDelay(
      removed.length ? refill : 0,
      withTiming(
        1,
        {
          duration: 220,
          easing: Easing.out(Easing.back(1.08)),
        },
        (finished) => {
          if (finished) runOnJS(finishTransition)();
        },
      ),
    );
    if (removed.length)
      popProgress.value = withTiming(
        refill,
        { duration: refill, easing: Easing.linear },
        (finished) => {
          if (finished) runOnJS(clearBurst)();
        },
      );
    previousBoard.current = board;
  }, [
    board,
    clearBurst,
    refill,
    finishTransition,
    fromSnapshot,
    layout,
    sprites,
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
    timing: burstSprites.length && !reducedMotion ? timing : undefined,
    bursts: reducedMotion
      ? []
      : burstSprites
          .filter((s, i) => s.special || i % Math.ceil(burstSprites.length / 9) === 0)
          .slice(0, 14),
    progress,
    popProgress,
    activeIds,
    fromSnapshot,
    toSnapshot,
  };
}
