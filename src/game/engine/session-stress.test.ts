/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getAdjacentCells } from './adjacency';
import { isBoardFilled } from './board';
import { validateConnection } from './connection';
import { applyMove, createDefaultLevel, createGameState } from './session';
import type { CellPosition, GameState } from '../types/engine';

function findConnection(state: GameState): CellPosition[] | null {
  const { board } = state;
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const start = { row, col };
      const origin = board.cells[row]?.[col]?.orb;
      if (!origin) {
        continue;
      }
      for (const next of getAdjacentCells(board, start)) {
        const second = board.cells[next.row]?.[next.col]?.orb;
        if (!second || (second.color !== origin.color && second.special !== 'rainbow')) {
          continue;
        }
        for (const third of getAdjacentCells(board, next)) {
          if (third.row === start.row && third.col === start.col) {
            continue;
          }
          const path = [start, next, third];
          if (validateConnection(board, path).valid) {
            return path;
          }
        }
      }
    }
  }
  return null;
}

describe('long gameplay session', () => {
  it('keeps a filled playable board across a long chain of moves', () => {
    let state = createGameState(
      createDefaultLevel({
        rows: 6,
        cols: 6,
        moveLimit: 80,
        seed: 77,
        objectives: [{ id: 'score', kind: 'score', target: 50_000, progress: 0 }],
      }),
    );

    let accepted = 0;
    for (let turn = 0; turn < 40; turn += 1) {
      const path = findConnection(state);
      assert.ok(path);
      if (!path) {
        break;
      }
      const result = applyMove(state, path);
      assert.equal(result.accepted, true);
      assert.equal(result.state.score >= state.score, true);
      assert.equal(isBoardFilled(result.state.board), true);
      state = result.state;
      accepted += 1;
      if (state.status !== 'playing') {
        break;
      }
    }

    assert.equal(accepted >= 20, true);
    assert.equal(state.movesUsed, accepted);
  });
});
