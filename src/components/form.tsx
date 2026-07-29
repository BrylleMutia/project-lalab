import type { PropsWithChildren } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Field({
  label,
  hint,
  multiline,
  style,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.sm }}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        multiline={multiline}
        placeholderTextColor={theme.textSecondary}
        selectionColor={theme.primary}
        style={[
          {
            minHeight: multiline ? 112 : 48,
            paddingHorizontal: Spacing.lg,
            paddingVertical: Spacing.md,
            borderWidth: 1,
            borderColor: theme.outline,
            borderRadius: Radius.md,
            color: theme.text,
            backgroundColor: theme.paper,
            fontSize: 16,
            lineHeight: 23,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
        {...props}
      />
      {hint ? (
        <AppText variant="caption" color={theme.textSecondary}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function FormSection({ title, children }: PropsWithChildren<{ title?: string }>) {
  return (
    <View style={{ gap: Spacing.md }}>
      {title ? <AppText variant="title">{title}</AppText> : null}
      {children}
    </View>
  );
}
