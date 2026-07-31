import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Glyph } from '@/components/glyph';
import { Radius, Spacing } from '@/constants/theme';
import type { Visibility } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';

export function PrimaryButton({
  children,
  onPress,
  disabled = false,
  icon,
}: PropsWithChildren<{
  onPress: () => void;
  disabled?: boolean;
  icon?: 'calendar' | 'check' | 'compose' | 'share';
}>) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: process.env.EXPO_OS === 'ios' ? 44 : 48,
        paddingHorizontal: Spacing.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        borderRadius: Radius.md,
        borderCurve: 'continuous',
        backgroundColor: disabled
          ? theme.outline
          : pressed
            ? theme.primaryPressed
            : theme.primary,
      })}>
      {icon ? <Glyph name={icon} size={18} color={theme.onPrimary} /> : null}
      <AppText variant="label" color={disabled ? theme.textSecondary : theme.onPrimary}>
        {children}
      </AppText>
    </Pressable>
  );
}

export function TextButton({
  children,
  onPress,
  destructive = false,
  disabled = false,
}: PropsWithChildren<{ onPress: () => void; destructive?: boolean; disabled?: boolean }>) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: process.env.EXPO_OS === 'ios' ? 44 : 48,
        paddingHorizontal: Spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : pressed ? 0.65 : 1,
      })}>
      <AppText variant="label" color={destructive ? theme.error : theme.accent}>
        {children}
      </AppText>
    </Pressable>
  );
}

export function SecondaryButton({
  children,
  onPress,
  disabled = false,
  icon,
}: PropsWithChildren<{
  onPress: () => void;
  disabled?: boolean;
  icon?: 'calendar' | 'camera' | 'compose' | 'plus';
}>) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: process.env.EXPO_OS === 'ios' ? 44 : 48,
        paddingHorizontal: Spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        borderRadius: Radius.md,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: disabled ? theme.outline : theme.outlineStrong,
        backgroundColor: pressed ? theme.roseWash : theme.paper,
      })}>
      {icon ? <Glyph name={icon} size={18} color={disabled ? theme.outlineStrong : theme.accent} /> : null}
      <AppText variant="label" color={disabled ? theme.outlineStrong : theme.accent}>
        {children}
      </AppText>
    </Pressable>
  );
}

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
      <AppText variant="title" style={{ flex: 1 }}>
        {title}
      </AppText>
      {action}
    </View>
  );
}

export function VisibilitySelector({
  value,
  onChange,
  privateDisabled = false,
}: {
  value: Visibility;
  onChange: (value: Visibility) => void;
  privateDisabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: 'row',
        padding: 3,
        borderRadius: Radius.md,
        backgroundColor: theme.tray,
      }}>
      {(['shared', 'private'] as const).map((option) => {
        const selected = value === option;
        const disabled = option === 'private' && privateDisabled;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option)}
            style={{
              minHeight: 44,
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: Spacing.sm,
              borderRadius: Radius.sm,
              backgroundColor: selected ? theme.paper : 'transparent',
            }}>
            <Glyph
              name={option === 'private' ? 'lock' : 'people'}
              size={17}
              color={disabled ? theme.outlineStrong : selected ? theme.accent : theme.textSecondary}
            />
            <AppText
              variant="label"
              color={disabled ? theme.outlineStrong : selected ? theme.text : theme.textSecondary}>
              {option === 'shared' ? 'Shared' : 'Private'}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StatusChip({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'rose' | 'success' | 'warning';
}) {
  const theme = useTheme();
  const color =
    tone === 'success'
      ? theme.success
      : tone === 'warning'
        ? theme.warning
        : tone === 'rose'
          ? theme.accent
          : theme.textSecondary;
  const background = tone === 'rose' ? theme.roseWash : theme.paperSecondary;
  return (
    <View
      style={{
        minHeight: 28,
        paddingHorizontal: 10,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: Radius.pill,
        backgroundColor: background,
      }}>
      <AppText variant="caption" color={color}>
        {label}
      </AppText>
    </View>
  );
}
