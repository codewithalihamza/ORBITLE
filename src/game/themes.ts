import type { OrbColor } from '@/game/types';

export type OrbThemeId = 'classic' | 'aurora' | 'ember' | 'prism';

export type OrbTonePaint = {
  core: string;
  mid: string;
  shade: string;
  glow: string;
};

export type OrbThemeDefinition = {
  id: OrbThemeId;
  name: string;
  cost: number;
  summary: string;
  tones: Record<OrbColor, OrbTonePaint>;
};

export const DEFAULT_ORB_THEME_ID: OrbThemeId = 'classic';

export const ORB_THEME_IDS: readonly OrbThemeId[] = ['classic', 'aurora', 'ember', 'prism'];

export const ORB_THEMES: Record<OrbThemeId, OrbThemeDefinition> = {
  classic: {
    id: 'classic',
    name: 'Classic Orbit',
    cost: 0,
    summary: 'The original cyan, violet, pink, orange, and gold orbs.',
    tones: {
      cyan: { core: '#9AF3FF', mid: '#3EE0FF', shade: '#127EA8', glow: 'rgba(62, 224, 255, 0.38)' },
      violet: {
        core: '#D2C4FF',
        mid: '#9B7BFF',
        shade: '#4A2FB8',
        glow: 'rgba(155, 123, 255, 0.34)',
      },
      pink: { core: '#FFB3E4', mid: '#FF4FBF', shade: '#A31478', glow: 'rgba(255, 79, 191, 0.34)' },
      orange: {
        core: '#FFC59A',
        mid: '#FF8A3D',
        shade: '#B84A0C',
        glow: 'rgba(255, 138, 61, 0.34)',
      },
      yellow: {
        core: '#FFE7A8',
        mid: '#FFD166',
        shade: '#C48A12',
        glow: 'rgba(255, 209, 102, 0.36)',
      },
    },
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora Veil',
    cost: 180,
    summary: 'Cool mint and ice tones with a polar glow.',
    tones: {
      cyan: { core: '#D8FFF6', mid: '#5CFFB0', shade: '#1A9A72', glow: 'rgba(92, 255, 176, 0.36)' },
      violet: {
        core: '#D7F4FF',
        mid: '#7AD7FF',
        shade: '#2A78B8',
        glow: 'rgba(122, 215, 255, 0.34)',
      },
      pink: {
        core: '#E8D8FF',
        mid: '#B48CFF',
        shade: '#5A3CB8',
        glow: 'rgba(180, 140, 255, 0.34)',
      },
      orange: {
        core: '#C9FFE8',
        mid: '#3DDC97',
        shade: '#147A58',
        glow: 'rgba(61, 220, 151, 0.34)',
      },
      yellow: {
        core: '#F4FFD2',
        mid: '#D4F56A',
        shade: '#7A9A18',
        glow: 'rgba(212, 245, 106, 0.34)',
      },
    },
  },
  ember: {
    id: 'ember',
    name: 'Ember Forge',
    cost: 260,
    summary: 'Warm copper, rose, and solar glass.',
    tones: {
      cyan: { core: '#FFD8C2', mid: '#FF8A5B', shade: '#B8441C', glow: 'rgba(255, 138, 91, 0.36)' },
      violet: {
        core: '#FFD0E4',
        mid: '#FF6B9A',
        shade: '#B82858',
        glow: 'rgba(255, 107, 154, 0.34)',
      },
      pink: { core: '#FFE0B8', mid: '#FFB347', shade: '#C46A10', glow: 'rgba(255, 179, 71, 0.34)' },
      orange: {
        core: '#FFC9A0',
        mid: '#FF6A2A',
        shade: '#B83208',
        glow: 'rgba(255, 106, 42, 0.36)',
      },
      yellow: {
        core: '#FFF1B8',
        mid: '#FFCC4D',
        shade: '#C48810',
        glow: 'rgba(255, 204, 77, 0.36)',
      },
    },
  },
  prism: {
    id: 'prism',
    name: 'Prism Night',
    cost: 360,
    summary: 'High-contrast jewel glass for late-game boards.',
    tones: {
      cyan: { core: '#F2FBFF', mid: '#4DE1FF', shade: '#0B6E96', glow: 'rgba(77, 225, 255, 0.4)' },
      violet: {
        core: '#F4EEFF',
        mid: '#8A6BFF',
        shade: '#3A22B0',
        glow: 'rgba(138, 107, 255, 0.38)',
      },
      pink: { core: '#FFEAF8', mid: '#FF3DDC', shade: '#A01088', glow: 'rgba(255, 61, 220, 0.38)' },
      orange: {
        core: '#FFF0E4',
        mid: '#FF7A1A',
        shade: '#B83C00',
        glow: 'rgba(255, 122, 26, 0.38)',
      },
      yellow: {
        core: '#FFFBEA',
        mid: '#FFE14A',
        shade: '#C49A00',
        glow: 'rgba(255, 225, 74, 0.4)',
      },
    },
  },
};

export function isOrbThemeId(value: string): value is OrbThemeId {
  return ORB_THEME_IDS.includes(value as OrbThemeId);
}

export function getOrbTheme(id: string | null | undefined): OrbThemeDefinition {
  if (id && isOrbThemeId(id)) {
    return ORB_THEMES[id];
  }
  return ORB_THEMES.classic;
}

export function createUnlockedThemes(): OrbThemeId[] {
  return [DEFAULT_ORB_THEME_ID];
}

export function sanitizeUnlockedThemes(value: readonly string[] | null | undefined): OrbThemeId[] {
  const unlocked = new Set<OrbThemeId>([DEFAULT_ORB_THEME_ID]);
  for (const entry of value ?? []) {
    if (isOrbThemeId(entry)) {
      unlocked.add(entry);
    }
  }
  return ORB_THEME_IDS.filter((id) => unlocked.has(id));
}

export function isThemeUnlocked(unlocked: readonly string[], id: OrbThemeId): boolean {
  return id === DEFAULT_ORB_THEME_ID || unlocked.includes(id);
}
