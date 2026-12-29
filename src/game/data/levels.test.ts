/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createEngineLevelFromDefinition } from './puzzle-config';
import { LEVEL_COUNT, LEVELS, getLevelById, getNextLevelId } from './levels';
import { TUTORIAL_LEVELS } from './tutorial-levels';
import { createGameState } from '../engine/session';

const ALL_COLORS = new Set(['cyan', 'violet', 'pink', 'orange', 'yellow']);

function obstacleCount(levelId: string, kind: 'locked' | 'blocker'): number {
  return getLevelById(levelId)?.obstacles.filter((obstacle) => obstacle.kind === kind).length ?? 0;
}

describe('level catalog', () => {
  it('defines 150 sequential campaign levels', () => {
    assert.equal(LEVELS.length, LEVEL_COUNT);
    assert.equal(LEVELS.length, 150);

    const ids = LEVELS.map((level) => level.id);
    assert.deepEqual(
      ids,
      Array.from({ length: 150 }, (_, index) => String(index + 1)),
    );
    assert.equal(new Set(ids).size, 150);
    assert.equal(new Set(LEVELS.map((level) => level.name)).size, 150);
  });

  it('gives every level the required configuration fields', () => {
    for (const level of LEVELS) {
      assert.equal(level.id, String(level.index));
      assert.equal(level.rows >= 5, true);
      assert.equal(level.cols >= 5, true);
      assert.equal(level.colors.length >= 3, true);
      assert.equal(
        level.colors.every((color) => ALL_COLORS.has(color)),
        true,
      );
      assert.equal(level.maxMoves >= 12, true);
      assert.equal(level.parMoves >= 3, true);
      assert.equal(level.parMoves < level.maxMoves, true);
      assert.equal(level.rewardCoins > 0, true);
      assert.equal(Number.isInteger(level.seed), true);
      assert.ok(level.objective);
      assert.ok(Array.isArray(level.obstacles));
      assert.ok(Array.isArray(level.specialOrbs));

      if (level.objective.kind === 'score' || level.objective.kind === 'clearOrbs') {
        assert.equal(level.objective.target > 0, true);
      }
      if (level.objective.kind === 'collectColor') {
        assert.equal(level.colors.includes(level.objective.color), true);
        assert.equal(level.objective.target > 0, true);
      }
      if (level.objective.kind === 'collectColors') {
        assert.equal(level.objective.targets.length >= 2, true);
        for (const entry of level.objective.targets) {
          assert.equal(level.colors.includes(entry.color), true);
        }
      }

      for (const obstacle of level.obstacles) {
        assert.equal(obstacle.row >= 0 && obstacle.row < level.rows, true);
        assert.equal(obstacle.col >= 0 && obstacle.col < level.cols, true);
      }
    }
  });

  it('assigns the requested difficulty bands', () => {
    for (const level of LEVELS) {
      if (level.index <= 10) {
        assert.equal(level.difficulty === 'tutorial' || level.difficulty === 'easy', true);
      } else if (level.index <= 30) {
        assert.equal(level.difficulty, 'normal');
      } else if (level.index <= 60) {
        assert.equal(level.difficulty, 'intermediate');
      } else {
        assert.equal(level.difficulty, 'advanced');
      }
    }
  });

  it('keeps the first 10 levels as handcrafted tutorial boards', () => {
    assert.equal(TUTORIAL_LEVELS.length, 10);
    assert.equal(TUTORIAL_LEVELS[0]?.objective.kind, 'score');
    assert.equal(TUTORIAL_LEVELS[1]?.objective.kind, 'collectColor');
    assert.equal(TUTORIAL_LEVELS[4]?.maxMoves, 16);
    assert.equal(obstacleCount('6', 'locked') > 0, true);
    assert.equal(TUTORIAL_LEVELS[6]?.objective.kind, 'collectColors');
    assert.equal(obstacleCount('8', 'blocker') > 0, true);
    assert.equal((TUTORIAL_LEVELS[8]?.specialOrbs.length ?? 0) > 0, true);
    assert.equal(TUTORIAL_LEVELS[9]?.colors.length, 5);

    for (const level of TUTORIAL_LEVELS) {
      assert.ok(level.tutorialHint);
      assert.equal(level.chapterId, 'spark');
    }
  });

  it('introduces mechanics gradually', () => {
    for (let index = 1; index <= 5; index += 1) {
      const level = getLevelById(String(index));
      assert.equal(level?.obstacles.length, 0);
      assert.equal(level?.specialOrbs.length, 0);
    }

    assert.equal(obstacleCount('6', 'locked') > 0, true);
    assert.equal(getLevelById('7')?.objective.kind, 'collectColors');
    assert.equal(obstacleCount('8', 'blocker') > 0, true);
    assert.equal((getLevelById('9')?.specialOrbs.length ?? 0) > 0, true);

    const later = getLevelById('40');
    assert.equal((later?.obstacles.length ?? 0) > 0, true);
    assert.equal((later?.specialOrbs.length ?? 0) > 0, true);
  });

  it('builds a deterministic engine level from each catalog entry', () => {
    const definition = getLevelById('12');
    assert.ok(definition);
    if (!definition) {
      return;
    }

    const first = createGameState(createEngineLevelFromDefinition(definition));
    const second = createGameState(createEngineLevelFromDefinition(definition));
    assert.deepEqual(
      first.board.cells.map((row) => row.map((cell) => cell.orb?.color ?? null)),
      second.board.cells.map((row) => row.map((cell) => cell.orb?.color ?? null)),
    );
    assert.equal(first.board.rows, definition.rows);
    assert.equal(getNextLevelId('12'), '13');
    assert.equal(getNextLevelId('100'), '101');
    assert.equal(getNextLevelId('150'), undefined);
  });
});
