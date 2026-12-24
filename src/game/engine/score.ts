import { ENERGY_ORB_SCORE, MIN_CONNECTION_LENGTH, SCORE_FACTOR } from './constants';
import type { Connection, Orb } from '../types/engine';

export function calculateScore(connection: Connection | number, energyOrbCount = 0): number {
  const length = typeof connection === 'number' ? connection : connection.cells.length;

  if (!Number.isFinite(length) || length < MIN_CONNECTION_LENGTH) {
    return 0;
  }

  const orbCount = Math.trunc(length);
  const energyBonus = Math.max(0, Math.trunc(energyOrbCount)) * ENERGY_ORB_SCORE;
  return orbCount * orbCount * SCORE_FACTOR + energyBonus;
}

export function countEnergyOrbs(orbs: readonly Orb[]): number {
  return orbs.filter((orb) => orb.special === 'energy').length;
}
