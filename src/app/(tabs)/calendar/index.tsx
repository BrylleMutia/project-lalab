import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { SecondaryButton, StatusChip } from '@/components/controls';
import { Glyph } from '@/components/glyph';
import { PartnerHeader } from '@/components/mail-garden';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import type { RelationshipItem } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

function monthCells(month: Date) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const firstDay = new Date(year, index, 1).getDay();
  const count = new Date(year, index + 1, 0).getDate();
  return [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: count }, (_, day) => new Date(year, index, day + 1)),
  ];
}

function dateKey(value: Date | string) {
  const date = typeof value === 'string' ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function itemDate(item: RelationshipItem) {
  return item.startsAt ?? item.dueAt;
}

export default function CalendarScreen() {
  const theme = useTheme();
  const { state, currentProfile, partnerProfile } = useLalab();
  const [month, setMonth] = React.useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = React.useState(() => dateKey(new Date()));
  const cells = monthCells(month);
  const visible = state.items.filter(
    (item) =>
      !item.deletedAt &&
      itemDate(item) &&
      (item.visibility === 'shared' || item.authorId === state.currentUserId),
  );
  const agenda = visible
    .filter((item) => dateKey(itemDate(item)!) === selected)
    .sort((a, b) => itemDate(a)!.localeCompare(itemDate(b)!));
  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month);

  function shiftMonth(amount: number) {
    setMonth((value) => new Date(value.getFullYear(), value.getMonth() + amount, 1));
  }

  return (
    <Screen>
      <PartnerHeader title="Our calendar" current={currentProfile} partner={partnerProfile} />
      <View
        style={{
          minHeight: 60,
          paddingHorizontal: Spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.md,
          borderRadius: Radius.md,
          backgroundColor: theme.paper,
        }}>
        <Glyph name="calendar" color={theme.accent} />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">Google Calendar</AppText>
          <AppText variant="caption" color={theme.textSecondary}>
            {state.calendarConnection.status === 'connected' ? 'Connected · one-way export' : 'Not connected'}
          </AppText>
        </View>
        <SecondaryButton onPress={() => router.push('/workspace' as never)}>Manage</SecondaryButton>
      </View>

      <View style={{ gap: Spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => shiftMonth(-1)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '180deg' }] }}>
            <Glyph name="chevron" color={theme.accent} />
          </Pressable>
          <AppText variant="headline" style={{ flex: 1, textAlign: 'center' }}>
            {monthLabel}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => shiftMonth(1)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name="chevron" color={theme.accent} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <AppText
              key={day}
              variant="caption"
              color={theme.textSecondary}
              style={{ width: '14.285%', textAlign: 'center' }}>
              {day.slice(0, 1)}
            </AppText>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((day, index) => {
            if (!day) return <View key={`blank-${index}`} style={{ width: '14.285%', height: 52 }} />;
            const key = dateKey(day);
            const selectedDay = key === selected;
            const dayItems = visible.filter((item) => dateKey(itemDate(item)!) === key);
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${day.toLocaleDateString()}, ${dayItems.length} items`}
                accessibilityState={{ selected: selectedDay }}
                onPress={() => setSelected(key)}
                style={{ width: '14.285%', height: 52, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 19,
                    backgroundColor: selectedDay ? theme.primary : 'transparent',
                  }}>
                  <AppText color={selectedDay ? theme.onPrimary : theme.text}>{day.getDate()}</AppText>
                </View>
                {dayItems.length ? (
                  <View style={{ position: 'absolute', bottom: 1, flexDirection: 'row', gap: 2 }}>
                    {dayItems.slice(0, 3).map((item) => (
                      <View
                        key={item.id}
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: item.visibility === 'private' ? theme.warning : theme.primary,
                        }}
                      />
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: Spacing.lg }}>
          <StatusChip label="Date" tone="rose" />
          <StatusChip label="Shared" />
          <StatusChip label="Personal" tone="warning" />
        </View>
      </View>

      <View style={{ gap: Spacing.md }}>
        <AppText variant="title">
          {new Date(`${selected}T12:00:00`).toLocaleDateString('en', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </AppText>
        {agenda.length ? (
          agenda.map((item) => (
            <PaperRow
              key={item.id}
              icon={item.kind === 'todo' ? 'check' : 'calendar'}
              title={item.title}
              detail={itemDate(item) ? new Date(itemDate(item)!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : undefined}
              meta={item.sourceItemId ? 'From bucket list' : item.visibility === 'private' ? 'Personal' : 'Shared'}
              onPress={() => router.push(`/calendar/${item.id}` as never)}
            />
          ))
        ) : (
          <AppText color={theme.textSecondary}>No plans on this day. Space can be a plan too.</AppText>
        )}
      </View>
      <SecondaryButton icon="plus" onPress={() => router.push('/capture')}>
        Add an event
      </SecondaryButton>
    </Screen>
  );
}
