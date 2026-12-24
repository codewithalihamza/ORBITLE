export type {
  BoardLayout,
  ChapterDefinition,
  ChapterId,
  DifficultyBand,
  LevelDefinition,
  LevelId,
  LevelObjectiveDefinition,
  SessionPhase,
} from './game';
export { objectivesFromDefinition } from './game';

export type {
  Board,
  Cell,
  CellPosition,
  Connection,
  ConnectionInvalidReason,
  ConnectionValidation,
  GameState,
  Level,
  LevelObstacle,
  LevelStatus,
  MoveResult,
  Objective,
  ObjectiveKind,
  ObstacleKind,
  Orb,
  OrbColor,
  RandomSource,
  SpecialOrbKind,
  SpecialOrbSpawn,
} from './engine';
