import { Text, type TextProps, type TextStyle } from 'react-native';

import { palette, typography } from '@/theme';

type GameTextVariant = keyof typeof typography;

type GameTextProps = TextProps & {
  variant?: GameTextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
};

export function GameText({
  variant = 'body',
  color = palette.text,
  align,
  style,
  ...rest
}: GameTextProps) {
  return <Text style={[typography[variant], { color, textAlign: align }, style]} {...rest} />;
}
