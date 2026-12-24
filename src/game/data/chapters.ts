import { palette } from '@/theme';
import type { ChapterDefinition } from '@/game/types';

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'spark',
    name: 'Spark Belt',
    subtitle: 'Learn the pull of a single orbit.',
    accent: palette.cyan,
  },
  {
    id: 'drift',
    name: 'Drift Rings',
    subtitle: 'Crossed paths and tighter timing.',
    accent: palette.magenta,
  },
  {
    id: 'corona',
    name: 'Corona Gate',
    subtitle: 'Dense systems around a bright core.',
    accent: palette.gold,
  },
];
