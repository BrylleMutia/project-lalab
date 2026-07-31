import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip } from '@/components/controls';
import { Glyph } from '@/components/glyph';
import { BotanicalSprig, PartnerHeader, SegmentedControl } from '@/components/mail-garden';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import type { BucketCategory, RelationshipItem } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import { getBucketPhotoUrl } from '@/repositories/media-repository';
import { getSecureValue, setSecureValue } from '@/lib/local-database';

type Segment = 'bucket' | 'todos' | 'notes';

const categories: { value: 'all' | BucketCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'travel', label: 'Travel' },
  { value: 'food', label: 'Food' },
  { value: 'event', label: 'Events' },
  { value: 'place', label: 'Places' },
];

function itemIcon(item: RelationshipItem): 'calendar' | 'check' | 'note' {
  return item.kind === 'todo' ? 'check' : item.kind === 'bucket_item' ? 'calendar' : 'note';
}

function BucketItemRow({ item, planned }: { item: RelationshipItem; planned: boolean }) {
  const theme = useTheme();
  const [coverUrl, setCoverUrl] = React.useState<string>();
  React.useEffect(() => {
    if (!item.coverPath) return;
    getBucketPhotoUrl(item.coverPath)
      .then((value) => setCoverUrl(value ?? undefined))
      .catch(() => undefined);
  }, [item.coverPath]);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/notes/${item.id}` as never)}
      style={({ pressed }) => ({
        minHeight: 94,
        padding: Spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        borderRadius: Radius.md,
        backgroundColor: pressed ? theme.roseWash : theme.paper,
      })}>
      {coverUrl ? (
        <Image
          source={coverUrl}
          accessibilityLabel={`Cover photo for ${item.title}`}
          contentFit="cover"
          style={{ width: 82, height: 70, borderRadius: Radius.sm }}
        />
      ) : (
        <View
          style={{
            width: 54,
            height: 54,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: Radius.md,
            backgroundColor: theme.roseWash,
          }}>
          <Glyph name="heart" color={theme.accent} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant="title">{item.title}</AppText>
        {item.detail ? (
          <AppText variant="caption" color={theme.textSecondary} numberOfLines={2}>
            {item.detail}
          </AppText>
        ) : null}
        <AppText variant="caption" color={theme.accent}>
          {item.bucketCategory ?? 'wish'}
          {planned ? ' · planned' : ''}
        </AppText>
      </View>
      <Glyph name="chevron" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function TogetherScreen() {
  const { segment: requestedSegment } = useLocalSearchParams<{ segment?: string }>();
  const theme = useTheme();
  const { state, currentProfile, partnerProfile, completeItem } = useLalab();
  const [segment, setSegmentState] = React.useState<Segment>(
    requestedSegment === 'todos' || requestedSegment === 'notes' ? requestedSegment : 'bucket',
  );
  const [category, setCategory] = React.useState<'all' | BucketCategory>('all');
  const [query, setQuery] = React.useState('');
  const authorized = state.items.filter(
    (item) =>
      !item.deletedAt &&
      (item.visibility === 'shared' || item.authorId === state.currentUserId) &&
      item.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const items =
    segment === 'bucket'
      ? authorized.filter(
          (item) =>
            (item.kind === 'bucket_item' || item.kind === 'date_idea') &&
            (category === 'all' || item.bucketCategory === category),
        )
      : segment === 'todos'
        ? authorized.filter((item) => item.kind === 'todo')
        : authorized.filter((item) => item.kind === 'mention');
  const plannedSourceIds = new Set(
    authorized
      .filter((item) => item.kind === 'event' && item.sourceItemId)
      .map((item) => item.sourceItemId),
  );
  const planned = authorized.filter(
    (item) => item.kind === 'bucket_item' && plannedSourceIds.has(item.id),
  ).length;

  React.useEffect(() => {
    if (requestedSegment === 'bucket' || requestedSegment === 'todos' || requestedSegment === 'notes') return;
    getSecureValue('together.segment')
      .then((value) => {
        if (value === 'bucket' || value === 'todos' || value === 'notes') {
          setSegmentState(value);
        }
      })
      .catch(() => undefined);
  }, [requestedSegment]);

  const setSegment = React.useCallback((value: Segment) => {
    setSegmentState(value);
    setSecureValue('together.segment', value).catch(() => undefined);
  }, []);

  return (
    <Screen>
      <PartnerHeader title="Our little world" current={currentProfile} partner={partnerProfile} />
      <SegmentedControl
        options={[
          { value: 'bucket', label: 'Bucket List' },
          { value: 'todos', label: 'Todos' },
          { value: 'notes', label: 'Notes' },
        ]}
        value={segment}
        onChange={setSegment}
      />
      <View
        style={{
          minHeight: 48,
          paddingHorizontal: Spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.sm,
          borderWidth: 1,
          borderColor: theme.outline,
          borderRadius: Radius.md,
          backgroundColor: theme.paper,
        }}>
        <Glyph name="search" size={19} color={theme.textSecondary} />
        <TextInput
          accessibilityLabel="Search Together"
          placeholder={`Search ${segment === 'bucket' ? 'wishes' : segment}`}
          placeholderTextColor={theme.textSecondary}
          value={query}
          onChangeText={setQuery}
          style={{ minHeight: 48, flex: 1, color: theme.text, fontSize: 16 }}
        />
      </View>

      {segment === 'bucket' ? (
        <View style={{ gap: Spacing.md }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
            {categories.map((option) => {
              const selected = category === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => setCategory(option.value)}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: Spacing.lg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: Radius.pill,
                    backgroundColor: selected ? theme.primary : theme.paper,
                    borderWidth: 1,
                    borderColor: selected ? theme.primary : theme.outline,
                  }}>
                  <AppText variant="label" color={selected ? theme.onPrimary : theme.textSecondary}>
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
            <AppText variant="title" style={{ flex: 1 }}>
              {authorized.filter((item) => item.kind === 'bucket_item').length} wishes · {planned} planned
            </AppText>
            <BotanicalSprig align="right" size={64} />
          </View>
        </View>
      ) : null}

      <View style={{ gap: Spacing.sm }}>
        {items.length ? (
          items.map((item) =>
            item.kind === 'bucket_item' ? (
              <BucketItemRow key={item.id} item={item} planned={plannedSourceIds.has(item.id)} />
            ) : (
              <PaperRow
              key={item.id}
              icon={itemIcon(item)}
              title={item.title}
              detail={item.detail}
              meta={[
                item.visibility,
                item.syncState !== 'synced' ? item.syncState : undefined,
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={
                item.kind === 'todo' && item.status === 'open'
                  ? () => completeItem(item.id).catch(() => undefined)
                  : () =>
                      router.push(
                        (item.kind === 'event' ? `/calendar/${item.id}` : `/notes/${item.id}`) as never,
                      )
              }
              trailing={
                item.status === 'completed' ? <StatusChip label="Completed" tone="success" /> : undefined
              }
              />
            ),
          )
        ) : (
          <View style={{ paddingVertical: Spacing.xxxl, alignItems: 'center', gap: Spacing.md }}>
            <AppText variant="title">A quiet page, ready for you</AppText>
            <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
              Add a wish, a shared task, or a detail you want to remember.
            </AppText>
          </View>
        )}
      </View>
      <PrimaryButton
        icon="compose"
        onPress={() =>
          router.push(
            `/capture?kind=${
              segment === 'bucket' ? 'bucket_item' : segment === 'todos' ? 'todo' : 'mention'
            }` as never,
          )
        }>
        {segment === 'bucket' ? 'Add a wish' : segment === 'todos' ? 'Add a todo' : 'Add a note'}
      </PrimaryButton>
    </Screen>
  );
}
