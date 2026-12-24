export const fonts = {
  display: 'Fredoka_700Bold',
  title: 'Fredoka_600SemiBold',
  body: 'Nunito_700Bold',
  bodyStrong: 'Nunito_800ExtraBold',
  caption: 'Nunito_700Bold',
} as const;

export const typography = {
  logo: {
    fontFamily: fonts.display,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: 3.2,
  },
  display: {
    fontFamily: fonts.display,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: 1.4,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: fonts.title,
    fontSize: 18,
    lineHeight: 24,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.caption,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.4,
  },
  button: {
    fontFamily: fonts.bodyStrong,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: 0.8,
  },
  hud: {
    fontFamily: fonts.bodyStrong,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0.3,
  },
} as const;
