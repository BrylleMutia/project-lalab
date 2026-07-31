import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { Glyph } from '@/components/glyph';
import { Radius, Spacing } from '@/constants/theme';
import type { DailyFeeling, MemberProfile } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';

export function BotanicalSprig({
  align = 'left',
  size = 82,
}: {
  align?: 'left' | 'right';
  size?: number;
}) {
  const theme = useTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ transform: [{ scaleX: align === 'right' ? -1 : 1 }] }}>
      <Svg width={size} height={size} viewBox="0 0 82 82">
        <Path d="M11 72C28 55 43 34 61 10" stroke={theme.botanical} strokeWidth="1.5" fill="none" />
        <Path d="M28 51c-9 0-14-5-16-11 9-1 14 3 16 11zM39 38c-8-1-12-6-13-12 8 0 13 4 13 12zM49 25c-7-1-10-5-10-11 7 1 10 5 10 11z" fill={theme.botanical} opacity=".75" />
        <Path d="M34 45c8-2 14 1 17 7-8 3-14 0-17-7zM46 31c7-2 12 0 16 5-7 3-12 1-16-5z" fill={theme.botanical} opacity=".6" />
        <Circle cx="61" cy="10" r="3.7" fill={theme.roseSoft} />
        <Circle cx="67" cy="16" r="3.2" fill={theme.primary} opacity=".55" />
        <Circle cx="57" cy="19" r="3" fill={theme.roseSoft} />
      </Svg>
    </View>
  );
}

function Avatar({ profile, offset = false }: { profile?: MemberProfile | undefined; offset?: boolean }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={profile ? profile.displayName : 'Partner not linked'}
      style={{
        width: 38,
        height: 38,
        marginLeft: offset ? -9 : 0,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 19,
        borderWidth: 2,
        borderColor: theme.paper,
        backgroundColor: offset ? theme.envelopePink : theme.roseWash,
        overflow: 'hidden',
      }}>
      {profile?.avatarUrl ? (
        <Image source={profile.avatarUrl} style={{ width: '100%', height: '100%' }} contentFit="cover" />
      ) : (
        <AppText variant="label" color={theme.deepRose}>
          {(profile?.displayName ?? '?').slice(0, 1).toUpperCase()}
        </AppText>
      )}
    </View>
  );
}

export function PartnerHeader({
  title,
  current,
  partner,
  showBell = false,
  bellHasUpdates = false,
}: {
  title: string;
  current: MemberProfile;
  partner?: MemberProfile | undefined;
  showBell?: boolean;
  bellHasUpdates?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
      <AppText variant="display" style={{ flex: 1 }}>
        {title}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open workspace and profiles"
        onPress={() => router.push('/workspace' as never)}
        style={({ pressed }) => ({
          minWidth: 76,
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.7 : 1,
        })}>
        <Avatar profile={current} />
        <Avatar profile={partner} offset />
      </Pressable>
      {showBell ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            bellHasUpdates ? 'Open updates, new items available' : 'Open updates'
          }
          onPress={() => router.push('/updates' as never)}
          style={({ pressed }) => ({
            width: 48,
            height: 48,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 24,
            backgroundColor: pressed ? theme.roseWash : theme.paper,
          })}>
          <Glyph name="bell" color={theme.text} />
          {bellHasUpdates ? (
            <View
              accessible={false}
              style={{
                position: 'absolute',
                right: 10,
                top: 9,
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: theme.primary,
              }}
            />
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: 'row',
        padding: 3,
        borderRadius: Radius.md,
        backgroundColor: theme.roseWash,
      }}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={{
              minHeight: 44,
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: Radius.sm,
              backgroundColor: selected ? theme.paper : 'transparent',
            }}>
            <AppText variant="label" color={selected ? theme.deepRose : theme.textSecondary}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const feelings: { value: DailyFeeling; label: string; face: string }[] = [
  { value: 'amazing', label: 'Amazing', face: '◡' },
  { value: 'good', label: 'Good', face: '⌣' },
  { value: 'okay', label: 'Okay', face: '—' },
  { value: 'tough', label: 'Tough', face: '⌢' },
  { value: 'hard', label: 'Hard', face: '︵' },
];

export function FeelingSelector({
  value,
  onChange,
}: {
  value?: DailyFeeling | undefined;
  onChange: (value: DailyFeeling) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.xs }}>
      {feelings.map((feeling) => {
        const selected = feeling.value === value;
        return (
          <Pressable
            key={feeling.value}
            accessibilityRole="radio"
            accessibilityLabel={`${feeling.label} feeling`}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(feeling.value)}
            style={{ minWidth: 52, minHeight: 72, flex: 1, alignItems: 'center', gap: 5 }}>
            <View
              style={{
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 22,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? theme.primary : theme.outline,
                backgroundColor: selected ? theme.envelopePink : theme.roseWash,
              }}>
              <AppText variant="title" color={selected ? theme.deepRose : theme.textSecondary}>
                {feeling.face}
              </AppText>
            </View>
            <AppText variant="caption" color={selected ? theme.deepRose : theme.textSecondary}>
              {feeling.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
