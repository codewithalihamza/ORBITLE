export const palette = {
  void: '#07061A',
  midnight: '#0C0828',
  deep: '#14103A',
  nebula: '#22185A',
  card: '#241C62',
  cardRaised: '#31267A',
  line: '#5A4FBE',
  text: '#F8F5FF',
  textMuted: '#C2BBE8',
  cyan: '#3EE0FF',
  cyanDeep: '#1494C7',
  violet: '#9B7BFF',
  violetDeep: '#5B3FD4',
  pink: '#FF4FBF',
  magenta: '#FF4FBF',
  pinkDeep: '#C2188A',
  orange: '#FF8A3D',
  orangeDeep: '#D45A12',
  yellow: '#FFD166',
  gold: '#FFD166',
  goldDeep: '#D49A1A',
  mint: '#5CFFB0',
  coral: '#FF6B6B',
  white: '#FFFFFF',
  overlay: 'rgba(7, 6, 26, 0.72)',
  glowCyan: 'rgba(62, 224, 255, 0.38)',
  glowPink: 'rgba(255, 79, 191, 0.34)',
  glowViolet: 'rgba(155, 123, 255, 0.34)',
  glowGold: 'rgba(255, 209, 102, 0.36)',
} as const;

export const orbTones = {
  cyan: {
    core: '#9AF3FF',
    mid: palette.cyan,
    shade: '#127EA8',
    glow: palette.glowCyan,
  },
  violet: {
    core: '#D2C4FF',
    mid: palette.violet,
    shade: '#4A2FB8',
    glow: palette.glowViolet,
  },
  pink: {
    core: '#FFB3E4',
    mid: palette.pink,
    shade: '#A31478',
    glow: palette.glowPink,
  },
  orange: {
    core: '#FFC59A',
    mid: palette.orange,
    shade: '#B84A0C',
    glow: 'rgba(255, 138, 61, 0.34)',
  },
  yellow: {
    core: '#FFE7A8',
    mid: palette.yellow,
    shade: '#C48A12',
    glow: palette.glowGold,
  },
} as const;

export type OrbTone = keyof typeof orbTones;

export const orbColors = [
  palette.cyan,
  palette.pink,
  palette.yellow,
  palette.mint,
  palette.orange,
  palette.violet,
] as const;

export type OrbColor = (typeof orbColors)[number];

export const gradients = {
  play: ['#7AF0FF', '#3EE0FF', '#1AA8E0'] as const,
  playLip: '#0E7AA8',
  daily: ['#FF8AD8', '#FF4FBF', '#B44BFF'] as const,
  dailyLip: '#8A1A78',
  gold: ['#FFE7A0', '#FFD166', '#F0A93A'] as const,
  goldLip: '#B87A10',
  card: ['#32267C', '#1C1654'] as const,
  hud: ['#2C2474', '#1A1450'] as const,
  settings: ['#3A3188', '#221C5C'] as const,
};
