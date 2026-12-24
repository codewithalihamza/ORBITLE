export type ChapterId = 'spark' | 'drift' | 'corona';

export type LevelId = string;

export type LevelDefinition = {
  id: LevelId;
  chapterId: ChapterId;
  indexInChapter: number;
  name: string;
  ringCount: number;
  moveBudget: number;
  parMoves: number;
};

export type ChapterDefinition = {
  id: ChapterId;
  name: string;
  subtitle: string;
  accent: string;
};

export type BoardLayout = {
  size: number;
  center: number;
  coreRadius: number;
  ringRadii: number[];
};

export type SessionPhase = 'idle' | 'ready';
