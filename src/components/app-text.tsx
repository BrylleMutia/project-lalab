import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type TextVariant =
  | 'display'
  | 'headline'
  | 'title'
  | 'letter'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'caption';

const variants: Record<TextVariant, TextStyle> = {
  display: {
    fontFamily: 'Lora_600SemiBold',
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  headline: {
    fontFamily: 'Lora_600SemiBold',
    fontSize: 27,
    lineHeight: 35,
    fontWeight: '600',
    letterSpacing: -0.25,
  },
  title: {
    fontFamily: 'Lora_600SemiBold',
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
  letter: {
    fontFamily: 'Lora_400Regular',
    fontSize: 18,
    lineHeight: 29,
    fontWeight: '400',
  },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
};

export function AppText({
  variant = 'body',
  color,
  selectable = true,
  style,
  ...props
}: TextProps & { variant?: TextVariant; color?: string }) {
  const theme = useTheme();
  return (
    <Text
      selectable={selectable}
      style={[{ color: color ?? theme.text }, variants[variant], style]}
      {...props}
    />
  );
}
