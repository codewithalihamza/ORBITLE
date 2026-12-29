import { palette } from '@/theme';
import type { ChapterDefinition } from '@/game/types';

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'spark',
    name: 'Spark Belt',
    subtitle: 'Tutorial orbits that teach linking, color, and the first special cells.',
    accent: palette.cyan,
  },
  {
    id: 'drift',
    name: 'Drift Rings',
    subtitle: 'Normal puzzles with tighter moves and mixed collection goals.',
    accent: palette.magenta,
  },
  {
    id: 'corona',
    name: 'Corona Gate',
    subtitle: 'Intermediate boards with locks, blockers, and energy orbs together.',
    accent: palette.gold,
  },
  {
    id: 'nova',
    name: 'Nova Crown',
    subtitle: 'Advanced systems that demand long chains and careful planning.',
    accent: palette.violet,
  },
  {
    id: 'eclipse',
    name: 'Eclipse Reach',
    subtitle: 'Cross dense ice fields and recover lost stars.',
    accent: palette.coral,
  },
];
