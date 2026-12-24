export type OrbColor = 'cyan' | 'violet' | 'pink' | 'orange' | 'yellow';

export type ObjectiveKind = 'score' | 'collectColor' | 'clearOrbs';

export type LevelStatus = 'playing' | 'completed' | 'failed';

export type ConnectionInvalidReason =
  'tooShort' | 'outOfBounds' | 'emptyCell' | 'colorMismatch' | 'notAdjacent' | 'repeatedCell';

export interface CellPosition {
  row: number;
  col: number;
}

export interface Orb {
  id: string;
  color: OrbColor;
}

export interface Cell {
  row: number;
  col: number;
  orb: Orb | null;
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

export interface Level {
  id: string;
  name: string;
  rows: number;
  cols: number;
  colors: OrbColor[];
  moveLimit: number;
  objectives: Objective[];
  seed: number;
}

export interface GameState {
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
}

export interface MoveResult {
  accepted: boolean;
  reason: ConnectionInvalidReason | 'levelOver' | null;
  scoreGained: number;
  removedCount: number;
  state: GameState;
}

export interface RandomSource {
  next: () => number;
  getState: () => number;
}
