/// <reference types="node" />

import { planBlasts } from '../visual/blast-timing';
import { LEVELS } from '../data/levels';
import { createEngineLevelFromDefinition } from '../data/puzzle-config';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getAdjacentCells } from './adjacency';
import {
  cloneBoard,
  createBoardFromGrid,
  generateBoard,
  findHint,
  hasValidMove,
  isBoardFilled,
  unlockAdjacentLocks,
} from './board';
import { extendConnection, startConnection, validateConnection } from './connection';
import { DEFAULT_BOARD_COLS, DEFAULT_BOARD_ROWS, DEFAULT_ORB_COLORS } from './constants';
import { checkGameOver, checkLevelCompletion } from './objectives';
import { applyGravity, refillBoard, removeConnectedOrbs } from './resolve';
import { calculateScore } from './score';
import {
  applyExtraMoves,
  applyShuffle,
  specialFor,
  applyHammer,
  applyMove,
  applyRainbowOrb,
  createDefaultLevel,
  createGameState,
  reviveFailedAttempt,
  selectConnectionCell,
} from './session';
import type { Board, OrbColor } from '../types/engine';

function colorsOf(board: Board): (OrbColor | null)[][] {
  return board.cells.map((row) => row.map((cell) => cell.orb?.color ?? null));
}

function idsOf(board: Board): (string | null)[][] {
  return board.cells.map((row) => row.map((cell) => cell.orb?.id ?? null));
}

describe('generateBoard', () => {
  it('creates a filled 7x7 board with five colors by default', () => {
    const board = generateBoard({ seed: 42 });
    const usedColors = new Set<OrbColor>();

    assert.equal(board.rows, DEFAULT_BOARD_ROWS);
    assert.equal(board.cols, DEFAULT_BOARD_COLS);
    assert.equal(isBoardFilled(board), true);
    assert.equal(hasValidMove(board), true);

    for (const row of board.cells) {
      for (const cell of row) {
        assert.ok(cell.orb);
        if (!cell.orb) {
          continue;
        }
        usedColors.add(cell.orb.color);
        assert.equal(DEFAULT_ORB_COLORS.includes(cell.orb.color), true);
      }
    }

    assert.equal(usedColors.size > 0, true);
    assert.equal(DEFAULT_ORB_COLORS.length, 5);
  });

  it('is deterministic for the same seed', () => {
    const first = generateBoard({ seed: 99 });
    const second = generateBoard({ seed: 99 });
    assert.deepEqual(colorsOf(first), colorsOf(second));
  });

  it('rejects boards that cannot hold a three-orb connection', () => {
    assert.throws(() => generateBoard({ rows: 1, cols: 2, seed: 1 }));
  });
});

describe('getAdjacentCells', () => {
  it('includes horizontal, vertical, and diagonal neighbors', () => {
    const board = generateBoard({ seed: 7 });
    const adjacent = getAdjacentCells(board, { row: 3, col: 3 });
    const keys = new Set(adjacent.map((cell) => `${cell.row}:${cell.col}`));

    assert.equal(adjacent.length, 8);
    assert.equal(keys.has('2:2'), true);
    assert.equal(keys.has('2:3'), true);
    assert.equal(keys.has('3:4'), true);
    assert.equal(keys.has('4:4'), true);
  });

  it('clips neighbors at the board edge', () => {
    const board = generateBoard({ seed: 7 });
    const adjacent = getAdjacentCells(board, { row: 0, col: 0 });
    assert.equal(adjacent.length, 3);
  });
});

describe('validateConnection', () => {
  const board = createBoardFromGrid([
    ['cyan', 'cyan', 'cyan', 'violet'],
    ['pink', 'cyan', 'orange', 'yellow'],
    ['orange', 'yellow', 'cyan', 'pink'],
    ['violet', 'pink', 'orange', 'yellow'],
  ]);

  it('accepts a normal horizontal connection of three matching orbs', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.equal(result.valid, true);
    assert.equal(result.color, 'cyan');
    assert.equal(result.length, 3);
  });

  it('accepts diagonal movement', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 2 },
    ]);

    assert.equal(result.valid, true);
    assert.equal(result.color, 'cyan');
  });

  it('rejects connections shorter than three orbs', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'tooShort');
  });

  it('rejects mixed colors', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'colorMismatch');
  });

  it('rejects cells that are not adjacent', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 2, col: 2 },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'notAdjacent');
  });

  it('rejects repeated cells', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 1 },
      { row: 0, col: 1 },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'repeatedCell');
  });

  it('rejects out-of-bounds cells', () => {
    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 9 },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'outOfBounds');
  });

  it('rejects connections that pass through an empty cell', () => {
    const holed = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', null, 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const result = validateConnection(holed, [
      { row: 0, col: 1 },
      { row: 1, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'emptyCell');
  });
});

describe('selected connection', () => {
  it('builds and backtracks a drag path', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);

    let connection = startConnection(board, { row: 0, col: 0 });
    connection = extendConnection(board, connection, { row: 0, col: 1 });
    connection = extendConnection(board, connection, { row: 0, col: 2 });
    assert.equal(connection.cells.length, 3);

    connection = extendConnection(board, connection, { row: 0, col: 1 });
    assert.deepEqual(connection.cells, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
    ]);
  });
});

describe('calculateScore', () => {
  it('awards higher scores to longer connections', () => {
    const shortScore = calculateScore(3);
    const longScore = calculateScore(5);

    assert.equal(shortScore > 0, true);
    assert.equal(longScore > shortScore, true);
    assert.equal(calculateScore(2), 0);
    assert.equal(calculateScore(4) > calculateScore(3), true);
  });
});

describe('removeConnectedOrbs', () => {
  it('clears only the connected orbs and leaves the original board unchanged', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const snapshot = colorsOf(board);
    const next = removeConnectedOrbs(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.deepEqual(colorsOf(board), snapshot);
    assert.deepEqual(colorsOf(next), [
      [null, null, null],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
  });
});

describe('applyGravity', () => {
  it('drops remaining orbs downward and keeps their identity', () => {
    const board = createBoardFromGrid([
      ['cyan', null, 'pink'],
      [null, 'violet', null],
      ['orange', 'yellow', null],
    ]);
    const cyanId = board.cells[0]?.[0]?.orb?.id;
    const orangeId = board.cells[2]?.[0]?.orb?.id;
    const next = applyGravity(board);

    assert.deepEqual(colorsOf(next), [
      [null, null, null],
      ['cyan', 'violet', null],
      ['orange', 'yellow', 'pink'],
    ]);
    assert.equal(next.cells[1]?.[0]?.orb?.id, cyanId);
    assert.equal(next.cells[2]?.[0]?.orb?.id, orangeId);
    assert.deepEqual(colorsOf(board)[0], ['cyan', null, 'pink']);
  });
});

describe('refillBoard', () => {
  it('fills empty cells, keeps existing orbs, and stays deterministic', () => {
    const board = createBoardFromGrid([
      [null, 'cyan', null],
      ['pink', null, 'violet'],
      ['orange', 'yellow', 'pink'],
    ]);
    const keptCyan = board.cells[0]?.[1]?.orb?.id;
    const first = refillBoard(board, { seed: 123, requirePlayable: false });
    const second = refillBoard(board, { seed: 123, requirePlayable: false });

    assert.equal(isBoardFilled(first), true);
    assert.equal(first.cells[0]?.[1]?.orb?.id, keptCyan);
    assert.deepEqual(colorsOf(first), colorsOf(second));
    assert.equal(idsOf(board)[0]?.[0], null);
  });
});

describe('level completion and failure', () => {
  it('detects completed objectives', () => {
    assert.equal(
      checkLevelCompletion([{ id: 'score', kind: 'score', target: 90, progress: 90 }]),
      true,
    );
    assert.equal(
      checkLevelCompletion([{ id: 'score', kind: 'score', target: 90, progress: 40 }]),
      false,
    );
  });

  it('detects failure when moves run out before objectives are met', () => {
    assert.equal(
      checkGameOver({
        movesRemaining: 0,
        objectives: [{ id: 'score', kind: 'score', target: 200, progress: 90 }],
      }),
      true,
    );
    assert.equal(
      checkGameOver({
        movesRemaining: 2,
        objectives: [{ id: 'score', kind: 'score', target: 200, progress: 90 }],
      }),
      false,
    );
  });
});

describe('applyMove', () => {
  it('scores, clears, drops, refills, and tracks moves', () => {
    const level = createDefaultLevel({
      rows: 3,
      cols: 3,
      moveLimit: 5,
      seed: 11,
      objectives: [{ id: 'score', kind: 'score', target: 1000, progress: 0 }],
    });
    const state = createGameState(level);
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const prepared = {
      ...state,
      board,
    };

    const result = applyMove(prepared, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.equal(result.accepted, true);
    assert.equal(result.scoreGained, calculateScore(3));
    assert.equal(result.state.score, calculateScore(3));
    assert.equal(result.state.movesUsed, 1);
    assert.equal(result.state.movesRemaining, 4);
    assert.equal(isBoardFilled(result.state.board), true);
    assert.equal(result.state.objectives[0]?.progress, calculateScore(3));
  });

  it('does not spend a move on an invalid connection', () => {
    const state = createGameState(createDefaultLevel({ seed: 5, rows: 3, cols: 3 }));
    const result = applyMove(state, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
    ]);

    assert.equal(result.accepted, false);
    assert.equal(result.state.movesUsed, 0);
    assert.equal(result.reason, 'tooShort');
  });

  it('tracks the selected connection on the game state', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    let state = createGameState(createDefaultLevel({ rows: 3, cols: 3, seed: 3 }));
    state = { ...state, board };
    state = selectConnectionCell(state, { row: 0, col: 0 });
    state = selectConnectionCell(state, { row: 0, col: 1 });
    state = selectConnectionCell(state, { row: 0, col: 2 });

    assert.equal(state.selectedConnection.cells.length, 3);
    assert.equal(state.selectedConnection.color, 'cyan');
  });

  it('marks a level complete when the score objective is reached', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const state = {
      ...createGameState(
        createDefaultLevel({
          rows: 3,
          cols: 3,
          moveLimit: 3,
          seed: 8,
          objectives: [{ id: 'score', kind: 'score', target: 90, progress: 0 }],
        }),
      ),
      board,
    };

    const result = applyMove(state, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.equal(result.state.status, 'completed');
    assert.equal(checkLevelCompletion(result.state.objectives), true);
  });

  it('marks a level failed when the last move misses the objective', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const state = {
      ...createGameState(
        createDefaultLevel({
          rows: 3,
          cols: 3,
          moveLimit: 1,
          seed: 8,
          objectives: [{ id: 'score', kind: 'score', target: 1000, progress: 0 }],
        }),
      ),
      board,
    };

    const result = applyMove(state, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.equal(result.state.status, 'failed');
    assert.equal(
      checkGameOver({
        movesRemaining: result.state.movesRemaining,
        objectives: result.state.objectives,
        board: result.state.board,
      }),
      true,
    );
  });
});

describe('obstacles, locks, and energy orbs', () => {
  it('keeps blocker cells empty and unselectable', () => {
    const board = generateBoard({
      rows: 5,
      cols: 5,
      seed: 21,
      obstacles: [{ row: 2, col: 2, kind: 'blocker' }],
    });
    const blocker = board.cells[2]?.[2];
    assert.equal(blocker?.obstacle, true);
    assert.equal(blocker?.orb, null);

    const result = validateConnection(board, [
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
    ]);
    assert.equal(result.valid, false);
    assert.equal(result.reason, 'obstacleCell');
  });

  it('rejects locked orbs until a neighboring clear unlocks them', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const locked = board.cells[1]?.[1];
    assert.ok(locked);
    if (!locked) {
      return;
    }
    locked.locked = true;
    locked.lockHits = 1;

    const blocked = validateConnection(board, [
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ]);
    assert.equal(blocked.reason, 'lockedCell');

    const unlocked = unlockAdjacentLocks(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);
    assert.equal(unlocked.cells[1]?.[1]?.locked, false);
  });

  it('awards bonus score when an energy orb is collected', () => {
    const board = createBoardFromGrid([
      ['cyan', 'cyan', 'cyan'],
      ['pink', 'violet', 'orange'],
      ['yellow', 'pink', 'violet'],
    ]);
    const energy = board.cells[0]?.[1]?.orb;
    assert.ok(energy);
    if (!energy) {
      return;
    }
    energy.special = 'energy';

    const state = {
      ...createGameState(
        createDefaultLevel({
          rows: 3,
          cols: 3,
          moveLimit: 3,
          seed: 8,
          objectives: [{ id: 'score', kind: 'score', target: 90, progress: 0 }],
        }),
      ),
      board,
    };

    const result = applyMove(state, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);

    assert.equal(result.accepted, true);
    assert.equal(result.scoreGained, 140);
  });
});

describe('boosters', () => {
  it('lets a rainbow orb join a chain of any color', () => {
    const board = createBoardFromGrid([
      ['cyan', 'pink', 'cyan'],
      ['violet', 'orange', 'yellow'],
      ['pink', 'violet', 'orange'],
    ]);
    const rainbow = board.cells[0]?.[1]?.orb;
    assert.ok(rainbow);
    if (!rainbow) {
      return;
    }
    rainbow.special = 'rainbow';

    const result = validateConnection(board, [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ]);
    assert.equal(result.valid, true);
    assert.equal(result.color, 'cyan');
  });

  it('removes one orb with the hammer without spending a move', () => {
    const board = createBoardFromGrid([
      ['cyan', 'pink', 'violet'],
      ['orange', 'yellow', 'cyan'],
      ['pink', 'violet', 'orange'],
    ]);
    const state = {
      ...createGameState(
        createDefaultLevel({
          rows: 3,
          cols: 3,
          moveLimit: 4,
          seed: 3,
          objectives: [{ id: 'clear', kind: 'clearOrbs', target: 1, progress: 0 }],
        }),
      ),
      board,
    };

    const result = applyHammer(state, { row: 0, col: 0 });
    assert.equal(result.accepted, true);
    assert.equal(result.state.movesRemaining, 4);
    assert.equal(result.state.objectives[0]?.progress, 1);
    assert.equal(result.state.status, 'completed');
  });

  it('rejects hammer and rainbow targets that are locked or already wild', () => {
    const board = createBoardFromGrid([
      ['cyan', 'pink', 'violet'],
      ['orange', 'yellow', 'cyan'],
      ['pink', 'violet', 'orange'],
    ]);
    const locked = board.cells[1]?.[1];
    assert.ok(locked);
    if (!locked) {
      return;
    }
    locked.locked = true;
    locked.lockHits = 1;
    const rainbow = board.cells[0]?.[0]?.orb;
    assert.ok(rainbow);
    if (rainbow) {
      rainbow.special = 'rainbow';
    }

    const state = {
      ...createGameState(createDefaultLevel({ rows: 3, cols: 3, moveLimit: 4, seed: 3 })),
      board,
    };

    assert.equal(applyHammer(state, { row: 1, col: 1 }).reason, 'invalidTarget');
    assert.equal(applyRainbowOrb(state, { row: 0, col: 0 }).reason, 'alreadyRainbow');
  });

  it('adds five moves only while the level is still playing', () => {
    const playing = createGameState(createDefaultLevel({ moveLimit: 6, seed: 2 }));
    const boosted = applyExtraMoves(playing);
    assert.equal(boosted.accepted, true);
    assert.equal(boosted.state.movesRemaining, 11);

    const failed = applyExtraMoves({ ...playing, status: 'failed', movesRemaining: 0 });
    assert.equal(failed.accepted, false);
    assert.equal(failed.reason, 'levelOver');
  });
});

describe('rewarded continue', () => {
  it('revives a failed attempt with extra moves', () => {
    const failed = {
      ...createGameState(createDefaultLevel({ moveLimit: 8, seed: 9 })),
      status: 'failed' as const,
      movesRemaining: 0,
    };
    const revived = reviveFailedAttempt(failed, 5);
    assert.equal(revived.status, 'playing');
    assert.equal(revived.movesRemaining, 5);
  });
});

describe('immutability', () => {
  it('does not mutate the source board during gravity or refill', () => {
    const board = createBoardFromGrid([
      ['cyan', null, 'pink'],
      [null, 'violet', null],
      ['orange', 'yellow', null],
    ]);
    const copy = cloneBoard(board);
    applyGravity(board);
    refillBoard(board, { seed: 4, requirePlayable: false });
    assert.deepEqual(colorsOf(board), colorsOf(copy));
  });
});

describe('cosmic powers', () => {
  const fresh = () =>
    createGameState(
      createDefaultLevel({
        rows: 5,
        cols: 5,
        colors: ['cyan'],
        objectives: [{ id: 'goal', kind: 'score', progress: 0, target: 99999 }],
      }),
    );
  it('creates one power at each threshold and preserves the input board', () => {
    const path = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5].map((n) => ({
      row: Math.floor(n / 5),
      col: n % 5,
    }));
    for (const n of [4, 6, 8, 10]) {
      const p = fresh();
      const result = applyMove(p, path.slice(0, n));
      assert.ok(result.accepted);
      assert.deepEqual(
        result.state.board.cells
          .flat()
          .filter((c) => c.orb?.special)
          .map((c) => c.orb?.special),
        [specialFor(n)],
      );
      assert.ok(p.board.cells.flat().every((c) => !c.orb?.special));
    }
  });
  it('allows a new color after backtracking to a rainbow start', () => {
    const p = fresh();
    p.board.cells[0]![0]!.orb!.special = 'rainbow';
    p.board.cells[1]![0]!.orb!.color = 'pink';
    const first = { row: 0, col: 0 };
    const chain = extendConnection(p.board, startConnection(p.board, first), { row: 0, col: 1 });
    const back = extendConnection(p.board, chain, first);
    assert.equal(back.color, null);
    assert.equal(extendConnection(p.board, back, { row: 1, col: 0 }).color, 'pink');
  });
  it('raises and resets the chain multiplier', () => {
    const p = fresh();
    const path = [0, 1, 2, 3].map((col) => ({ row: 0, col }));
    const first = applyMove(p, path).state;
    const next = applyMove(first, path).state;
    assert.equal(first.multiplier, 1);
    assert.equal(next.multiplier, 1.25);
    for (const cell of next.board.cells.flat()) if (cell.orb) delete cell.orb.special;
    assert.equal(applyMove(next, path.slice(0, 3)).state.multiplier, 1);
  });
  it('resolves nested special blasts only once per orb', () => {
    const p = fresh();
    p.board.cells[0]![0]!.orb!.special = 'lightning';
    p.board.cells[0]![4]!.orb!.special = 'nova';
    p.board.cells[1]![3]!.orb!.special = 'galaxy';
    const result = applyHammer(p, { row: 0, col: 0 });
    assert.equal(result.state.blasts, 3);
    const timing = planBlasts(result.events);
    assert.deepEqual(
      timing.pulses.map((w) => w.kind),
      ['lightning', 'nova', 'galaxy'],
    );
    assert.deepEqual(
      timing.pulses.map((w) => w.targets.length),
      [9, 4, 25],
    );
    assert.equal(Object.keys(timing.popAt).length, 25);
    for (const [i, wave] of timing.pulses.entries()) {
      assert.ok(wave.at > (timing.pulses[i - 1]?.at ?? 0));
      assert.equal(timing.popAt[wave.id], wave.at);
    }
    assert.ok(Math.max(...Object.values(timing.popAt)) + 125 < timing.refill);
    assert.ok(!('events' in result.state));

    assert.equal(result.removedCount, 25);
    assert.equal(result.state.movesUsed, 0);
  });
  it('reports the exact activated color and excludes locked targets', () => {
    const p = fresh();
    p.board.cells[0]![0]!.orb!.color = 'pink';
    p.board.cells[0]![1]!.locked = true;
    const result = applyHammer(p, { row: 2, col: 2 }, 'rainbow');
    const timing = planBlasts(result.events);
    assert.equal(timing.pulses.length, 1);
    assert.equal(timing.pulses[0]!.kind, 'rainbow');
    assert.equal(Object.keys(timing.popAt).length, 23);
    assert.equal(timing.popAt[p.board.cells[0]![1]!.orb!.id], undefined);
    assert.equal(timing.popAt[p.board.cells[0]![0]!.orb!.id], undefined);
    assert.equal(planBlasts([]).pulses.length, 0);
  });
  it('strikes a cross, clears matching colors and shuffles identities', () => {
    const p = fresh();
    assert.equal(applyHammer(p, { row: 2, col: 2 }, 'strike').removedCount, 9);
    p.board.cells[4]![4]!.orb!.color = 'pink';
    assert.equal(applyHammer(p, { row: 2, col: 2 }, 'rainbow').removedCount, 24);
    const q = applyShuffle(p).state;
    assert.notDeepEqual(idsOf(q.board), idsOf(p.board));
    assert.deepEqual(idsOf(q.board).flat().sort(), idsOf(p.board).flat().sort());
  });
  it('counts tile layers, crystals and stars once per action', () => {
    const p = fresh();
    p.objectives = (['items', 'layers', 'crystals'] as const).map((kind) => ({
      id: kind,
      kind,
      target: 2,
      progress: 0,
    }));
    const c = p.board.cells[2]![2]!;
    c.item = true;
    c.layers = 2;
    Object.assign(p.board.cells[2]![3]!, { orb: null, obstacle: true, crystal: true });
    const q = applyHammer(p, c).state;
    assert.deepEqual(
      q.objectives.map((o) => o.progress),
      [1, 1, 1],
    );
    assert.deepEqual(
      applyHammer(q, c).state.objectives.map((o) => o.progress),
      [1, 2, 1],
    );
  });
  it('provides legal hints and reachable objective counts for every campaign board', () => {
    for (const definition of LEVELS) {
      let p = createGameState(createEngineLevelFromDefinition(definition));
      const cells = p.board.cells.flat();
      for (const obj of p.objectives) {
        if (obj.kind === 'items') assert.equal(cells.filter((c) => c.item).length, obj.target);
        if (obj.kind === 'layers')
          assert.equal(
            cells.reduce((n, c) => n + (c.layers ?? 0), 0),
            obj.target,
          );
        if (obj.kind === 'crystals')
          assert.equal(cells.filter((c) => c.crystal).length, obj.target);
      }
      for (let i = 0; i < 6 && p.status === 'playing'; i++) {
        const result = applyMove(p, findHint(p.board));
        assert.ok(result.accepted, definition.id);
        assert.ok(isBoardFilled(result.state.board));
        p = result.state;
      }
    }
  });
});
