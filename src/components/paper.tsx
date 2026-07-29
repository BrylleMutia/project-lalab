import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Glyph } from '@/components/glyph';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Postmark({ date = new Date() }: { date?: Date }) {
  const theme = useTheme();
  const formatted = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
  return (
    <View accessibilityLabel={`Today is ${formatted}`} style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 46, height: 1, backgroundColor: theme.outlineStrong }} />
        <AppText variant="caption" color={theme.textSecondary} style={{ letterSpacing: 1 }}>
          {formatted.toUpperCase()}
        </AppText>
        <View style={{ width: 46, height: 1, backgroundColor: theme.outlineStrong }} />
      </View>
      <View style={{ width: 86, height: 1, backgroundColor: theme.outline }} />
    </View>
  );
}

export function OpenLetter({
  label,
  title,
  detail,
  icon = 'spark',
  action,
}: {
  label: string;
  title: string;
  detail: string;
  icon?: 'spark' | 'lock' | 'reflection';
  action?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ paddingBottom: 52 }}>
      <View
        style={{
          minHeight: 260,
          overflow: 'hidden',
          gap: Spacing.xl,
          padding: Spacing.xxl,
          paddingTop: Spacing.xxxl,
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          backgroundColor: theme.paper,
          boxShadow: `0 12px 28px ${theme.shadow}`,
          zIndex: 2,
        }}>
        <View
          style={{
            position: 'absolute',
            right: -1,
            top: -1,
            width: 0,
            height: 0,
            borderLeftWidth: 52,
            borderBottomWidth: 52,
            borderLeftColor: 'transparent',
            borderBottomColor: theme.roseSoft,
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Glyph name={icon} size={18} color={theme.primary} />
          <AppText variant="label" color={theme.primary} style={{ letterSpacing: 0.6 }}>
            {label}
          </AppText>
        </View>
        <AppText variant="display" style={{ maxWidth: 540 }}>
          {title}
        </AppText>
        <AppText color={theme.textSecondary} style={{ maxWidth: 540 }}>
          {detail}
        </AppText>
        {action}
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 8,
          right: 8,
          height: 92,
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          backgroundColor: theme.primary,
          opacity: 0.92,
          zIndex: 1,
        }}>
        <View
          style={{
            alignSelf: 'center',
            width: 0,
            height: 0,
            borderLeftWidth: 118,
            borderRightWidth: 118,
            borderTopWidth: 54,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderTopColor: theme.roseSoft,
            opacity: 0.5,
          }}
        />
      </View>
    </View>
  );
}

export function CorrespondenceTray({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <View
      style={{
        gap: 1,
        padding: Spacing.sm,
        paddingBottom: Spacing.lg,
        borderRadius: Radius.lg,
        borderCurve: 'continuous',
        backgroundColor: theme.tray,
        boxShadow: `0 6px 18px ${theme.shadow}`,
      }}>
      <View style={{ overflow: 'hidden', borderRadius: Radius.md, borderCurve: 'continuous' }}>
        {children}
      </View>
      <View
        style={{
          alignSelf: 'center',
          width: 74,
          height: 8,
          marginTop: 5,
          borderRadius: Radius.pill,
          backgroundColor: theme.outlineStrong,
          opacity: 0.6,
        }}
      />
    </View>
  );
}

export function TrayRow({
  icon,
  title,
  detail,
  onPress,
  last = false,
}: {
  icon: 'calendar' | 'check' | 'note' | 'clock' | 'lock';
  title: string;
  detail?: string;
  onPress?: () => void;
  last?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 72,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        backgroundColor: pressed ? theme.roseWash : theme.paper,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: theme.outline,
      })}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: Radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.roseWash,
        }}>
        <Glyph name={icon} size={21} color={theme.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        {detail ? (
          <AppText variant="caption" color={theme.textSecondary}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {onPress ? <Glyph name="chevron" size={18} color={theme.textSecondary} /> : null}
    </Pressable>
  );
}

export function PaperRow({
  title,
  detail,
  meta,
  icon,
  onPress,
  trailing,
}: {
  title: string;
  detail?: string | undefined;
  meta?: string | undefined;
  icon: 'calendar' | 'check' | 'clock' | 'envelope' | 'lock' | 'note' | 'pause' | 'people' | 'reflection' | 'spark';
  onPress?: (() => void) | undefined;
  trailing?: ReactNode | undefined;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 72,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        borderRadius: Radius.md,
        borderCurve: 'continuous',
        backgroundColor: pressed ? theme.roseWash : theme.paper,
      })}>
      <Glyph name={icon} color={theme.primary} />
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        {detail ? (
          <AppText variant="caption" color={theme.textSecondary} numberOfLines={2}>
            {detail}
          </AppText>
        ) : null}
        {meta ? (
          <AppText variant="caption" color={theme.primary}>
            {meta}
          </AppText>
        ) : null}
      </View>
      {trailing ?? (onPress ? <Glyph name="chevron" size={18} color={theme.textSecondary} /> : null)}
    </Pressable>
  );
}
