import type { RandomSource } from '../types/engine';

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) {
    return 1;
  }

  const normalized = Math.trunc(seed) >>> 0;
  return normalized === 0 ? 1 : normalized;
}

export function createSeededRng(seed: number): RandomSource {
  let state = normalizeSeed(seed);

  return {
    next: () => {
      state += 0x6d2b79f5;
      let result = Math.imul(state ^ (state >>> 15), 1 | state);
      result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    },
    getState: () => state >>> 0,
  };
}

export function createRngFromSource(rng?: () => number, seed?: number): RandomSource {
  if (rng) {
    return {
      next: rng,
      getState: () => normalizeSeed(seed ?? 1),
    };
  }

  if (seed !== undefined) {
    return createSeededRng(seed);
  }

  return createSeededRng(Math.floor(Math.random() * 0xffffffff) || 1);
}

export function pickIndex(rng: RandomSource, length: number): number {
  if (length <= 0) {
    throw new Error('Cannot pick from an empty list.');
  }

  return Math.min(length - 1, Math.floor(rng.next() * length));
}
