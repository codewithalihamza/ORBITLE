export type OrbColor = 'cyan' | 'violet' | 'pink' | 'orange' | 'yellow';

export type ObjectiveKind =
  'score' | 'collectColor' | 'clearOrbs' | 'items' | 'layers' | 'crystals';

export type LevelStatus = 'playing' | 'completed' | 'failed';

export type SpecialOrbKind = 'energy' | 'rainbow' | 'lightning' | 'nova' | 'galaxy';

export type ObstacleKind = 'blocker' | 'locked';

export type ConnectionInvalidReason =
  | 'tooShort'
  | 'outOfBounds'
  | 'emptyCell'
  | 'colorMismatch'
  | 'notAdjacent'
  | 'repeatedCell'
  | 'lockedCell'
  | 'obstacleCell';

export interface CellPosition {
  row: number;
  col: number;
}

export interface Orb {
  id: string;
  color: OrbColor;
  special?: SpecialOrbKind;
}

export interface Cell {
  row: number;
  col: number;
  orb: Orb | null;
  obstacle: boolean;
  locked: boolean;
  lockHits: number;
  frozen?: boolean;
  layers?: number;
  item?: boolean;
  crystal?: boolean;
}

export interface Board {
  rows: number;
  cols: number;
  cells: Cell[][];
  nextOrbId: number;
}

export interface Connection {
  cells: CellPosition[];
  color: OrbColor | null;
}

export interface ConnectionValidation {
  valid: boolean;
  reason: ConnectionInvalidReason | null;
  color: OrbColor | null;
  length: number;
}

export interface Objective {
  id: string;
  kind: ObjectiveKind;
  target: number;
  progress: number;
  color?: OrbColor;
}

export interface LevelObstacle {
  row: number;
  col: number;
  kind: ObstacleKind;
  hits?: number;
}

export interface SpecialOrbSpawn {
  row: number;
  col: number;
  kind: SpecialOrbKind;
}

export interface Level {
  id: string;
  name: string;
  rows: number;
  cols: number;
  colors: OrbColor[];
  moveLimit: number;
  objectives: Objective[];
  seed: number;
  obstacles: LevelObstacle[];
  specialOrbs: SpecialOrbSpawn[];
  energyOrbChance: number;
}

export interface GameState {
  combo?: number;
  multiplier?: number;
  blasts?: number;
  levelId: string;
  board: Board;
  colors: OrbColor[];
  score: number;
  movesUsed: number;
  movesRemaining: number;
  objectives: Objective[];
  selectedConnection: Connection;
  status: LevelStatus;
  rngState: number;
  energyOrbChance: number;
}

// Transient visual events. These never enter the saved GameState.
export interface BlastEvent extends CellPosition {
  kind: Exclude<SpecialOrbKind, 'energy'>;
  id: string;
  targets: (CellPosition & { id: string })[];
}
export interface MoveResult {
  events?: BlastEvent[];
  accepted: boolean;
  reason: ConnectionInvalidReason | 'levelOver' | null;
  scoreGained: number;
  removedCount: number;
  state: GameState;
}

export type BoosterInvalidReason = 'levelOver' | 'invalidTarget' | 'alreadyRainbow';

export interface BoosterResult {
  events?: BlastEvent[];
  accepted: boolean;
  reason: BoosterInvalidReason | null;
  scoreGained: number;
  removedCount: number;
  state: GameState;
}

export interface RandomSource {
  next: () => number;
  getState: () => number;
}
