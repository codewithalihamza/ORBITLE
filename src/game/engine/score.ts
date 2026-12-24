import { MIN_CONNECTION_LENGTH, SCORE_FACTOR } from './constants';
import type { Connection } from '../types/engine';

export function calculateScore(connection: Connection | number): number {
  const length = typeof connection === 'number' ? connection : connection.cells.length;

  if (!Number.isFinite(length) || length < MIN_CONNECTION_LENGTH) {
    return 0;
  }

  const orbCount = Math.trunc(length);
  return orbCount * orbCount * SCORE_FACTOR;
}
