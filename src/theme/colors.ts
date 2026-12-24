export const palette = {
  void: '#07061A',
  deep: '#100E2E',
  nebula: '#1B1650',
  card: '#221C5C',
  cardRaised: '#2C2570',
  line: '#4A43A8',
  text: '#F7F4FF',
  textMuted: '#B7B1E0',
  cyan: '#3EE0FF',
  magenta: '#FF4FBF',
  gold: '#FFD166',
  mint: '#5CFFB0',
  coral: '#FF6B6B',
  violet: '#9B7BFF',
  white: '#FFFFFF',
  overlay: 'rgba(7, 6, 26, 0.72)',
} as const;

export const orbColors = [
  palette.cyan,
  palette.magenta,
  palette.gold,
  palette.mint,
  palette.coral,
  palette.violet,
] as const;

export type OrbColor = (typeof orbColors)[number];
