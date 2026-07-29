import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type TextVariant = 'display' | 'headline' | 'title' | 'body' | 'bodyStrong' | 'label' | 'caption';

const variants: Record<TextVariant, TextStyle> = {
  display: { fontSize: 36, lineHeight: 42, fontWeight: '800', letterSpacing: -0.7 },
  headline: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.35 },
  title: { fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -0.1 },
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
