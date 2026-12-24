import type { OrbColor } from '../types/engine';

export const BOARD_PADDING = 18;
export const CORE_RADIUS_RATIO = 0.12;
export const RING_STROKE = 3;
export const ORB_RADIUS = 11;
export const MAX_STARS = 3;

export const DEFAULT_BOARD_ROWS = 7;
export const DEFAULT_BOARD_COLS = 7;
export const MIN_CONNECTION_LENGTH = 3;
export const SCORE_FACTOR = 10;
export const ENERGY_ORB_SCORE = 50;
export const ENERGY_ORB_COLLECT_VALUE = 2;
export const MAX_BOARD_GENERATION_ATTEMPTS = 48;
export const DEFAULT_LOCK_HITS = 1;

export const DEFAULT_ORB_COLORS: readonly OrbColor[] = [
  'cyan',
  'violet',
  'pink',
  'orange',
  'yellow',
];

export const ADJACENT_OFFSETS: readonly { row: number; col: number }[] = [
  { row: -1, col: -1 },
  { row: -1, col: 0 },
  { row: -1, col: 1 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
  { row: 1, col: -1 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
];
