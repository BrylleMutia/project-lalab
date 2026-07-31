import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, VisibilitySelector } from '@/components/controls';
import { Field, FormSection } from '@/components/form';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import type { BucketCategory, RelationshipItemKind, Visibility } from '@/domain/types';
import { itemKindLabel } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import { scheduleItemReminder } from '@/services/notifications';
import { pickAndUploadBucketPhoto } from '@/repositories/media-repository';

const kinds: RelationshipItemKind[] = ['mention', 'bucket_item', 'todo', 'event', 'promise', 'action', 'profile_fact'];

export default function CaptureScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { state, partnerProfile, addItem } = useLalab();
  const [kind, setKind] = React.useState<RelationshipItemKind>('mention');
  const [visibility, setVisibility] = React.useState<Visibility>('shared');
  const [title, setTitle] = React.useState('');
  const [detail, setDetail] = React.useState('');
  const [when, setWhen] = React.useState('');
  const [bucketCategory, setBucketCategory] = React.useState<BucketCategory>('activity');
  const [coverPath, setCoverPath] = React.useState<string>();
  const [todoAssignee, setTodoAssignee] = React.useState<
    'unassigned' | 'me' | 'partner' | 'both'
  >('both');
  const [saving, setSaving] = React.useState(false);

  async function save() {
    if (!title.trim()) {
      Alert.alert('Add a short title', 'What would you like Lalab to remember?');
      return;
    }
    setSaving(true);
    try {
      const parsed = when.trim() ? new Date(when.trim()) : undefined;
      if (parsed && Number.isNaN(parsed.getTime())) {
        Alert.alert('Check the date', 'Use a date like 2026-08-02 15:00.');
        return;
      }
      const item = await addItem({
        kind,
        title,
        visibility,
        ...(detail.trim() ? { detail } : {}),
        ...(parsed
          ? kind === 'event'
            ? { startsAt: parsed.toISOString() }
            : { dueAt: parsed.toISOString() }
          : {}),
        ...(kind === 'profile_fact' && partnerProfile ? { subjectId: partnerProfile.id } : {}),
        ...(kind === 'promise' || kind === 'action' ? { assigneeId: state.currentUserId } : {}),
        ...(kind === 'todo' && todoAssignee === 'me'
          ? { assigneeId: state.currentUserId, assigneeMode: 'person' as const }
          : {}),
        ...(kind === 'todo' && todoAssignee === 'partner' && partnerProfile
          ? { assigneeId: partnerProfile.id, assigneeMode: 'person' as const }
          : {}),
        ...(kind === 'todo' && todoAssignee === 'both'
          ? { assigneeMode: 'both' as const }
          : {}),
        ...(kind === 'todo' && todoAssignee === 'unassigned'
          ? { assigneeMode: 'unassigned' as const }
          : {}),
        ...(kind === 'bucket_item' ? { bucketCategory } : {}),
        ...(kind === 'bucket_item' && coverPath ? { coverPath } : {}),
      });
      if (
        ((item.kind === 'event' && state.notificationPreferences.plan) ||
          (item.kind === 'promise' && state.notificationPreferences.promise)) &&
        (item.startsAt || item.dueAt)
      ) {
        await scheduleItemReminder(item, state.notificationPreferences).catch(() => false);
      }
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/together' as never);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <FormSection title="What is this?">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
          {kinds.map((option) => {
            const selected = option === kind;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  setKind(option);
                  if (option === 'profile_fact') setVisibility('shared');
                }}
                style={{
                  minHeight: 44,
                  paddingHorizontal: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: Radius.pill,
                  borderWidth: 1,
                  borderColor: selected ? theme.accent : theme.outline,
                  backgroundColor: selected ? theme.roseWash : theme.paper,
                }}>
                <AppText variant="label" color={selected ? theme.accent : theme.text}>
                  {itemKindLabel(option)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </FormSection>

      <FormSection title="Who can read it?">
        <VisibilitySelector
          value={visibility}
          onChange={setVisibility}
          privateDisabled={kind === 'profile_fact'}
        />
        <AppText variant="caption" color={theme.textSecondary}>
          {kind === 'profile_fact'
            ? 'A remembered profile fact is shared and cannot overwrite your partner’s own profile.'
            : visibility === 'private'
              ? 'Only you can fetch this record.'
              : 'Shared is selected by default for everyday couple records.'}
        </AppText>
      </FormSection>

      <Field
        label="Short title"
        placeholder={kind === 'mention' ? 'Wants to visit Pinto Art Museum' : 'A clear, useful title'}
        value={title}
        onChangeText={setTitle}
        maxLength={140}
      />
      {kind === 'bucket_item' ? (
        <FormSection title="Category">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
            {(['travel', 'food', 'event', 'place', 'activity', 'other'] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: bucketCategory === option }}
                onPress={() => setBucketCategory(option)}
                style={{
                  minHeight: 44,
                  paddingHorizontal: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: Radius.pill,
                  backgroundColor: bucketCategory === option ? theme.roseWash : theme.paper,
                  borderWidth: 1,
                  borderColor: bucketCategory === option ? theme.accent : theme.outline,
                }}>
                <AppText variant="label">{option.charAt(0).toUpperCase() + option.slice(1)}</AppText>
              </Pressable>
            ))}
          </View>
          <SecondaryButton
            icon="camera"
            onPress={() =>
              pickAndUploadBucketPhoto(state.currentUserId)
                .then((uploaded) => {
                  if (uploaded) setCoverPath(uploaded.path);
                })
                .catch((error) =>
                  Alert.alert(
                    'Couldn’t add the cover',
                    error instanceof Error ? error.message : 'Please try again.',
                  ),
                )
            }>
            {coverPath ? 'Cover photo added' : 'Add optional cover photo'}
          </SecondaryButton>
          <AppText variant="caption" color={theme.textSecondary}>
            Photo upload needs a connection. The wish itself can still be saved offline.
          </AppText>
        </FormSection>
      ) : null}
      {kind === 'todo' ? (
        <FormSection title="Assign to">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }}>
            {[
              { value: 'both', label: 'Both of us' },
              { value: 'me', label: 'Me' },
              { value: 'partner', label: partnerProfile?.displayName ?? 'Partner' },
              { value: 'unassigned', label: 'Unassigned' },
            ].map((option) => {
              const selected = todoAssignee === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  disabled={option.value === 'partner' && !partnerProfile}
                  onPress={() =>
                    setTodoAssignee(
                      option.value as 'unassigned' | 'me' | 'partner' | 'both',
                    )
                  }
                  style={{
                    minHeight: 44,
                    paddingHorizontal: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: Radius.pill,
                    borderWidth: 1,
                    borderColor: selected ? theme.accent : theme.outline,
                    backgroundColor: selected ? theme.roseWash : theme.paper,
                  }}>
                  <AppText variant="label">{option.label}</AppText>
                </Pressable>
              );
            })}
          </View>
        </FormSection>
      ) : null}
      <Field
        label="Helpful detail"
        placeholder="A little context for later"
        value={detail}
        onChangeText={setDetail}
        multiline
        maxLength={2000}
      />
      {kind === 'event' || kind === 'promise' || kind === 'action' || kind === 'todo' ? (
        <Field
          label={kind === 'event' ? 'Starts at (optional)' : 'Due at (optional)'}
          placeholder="2026-08-02 15:00"
          value={when}
          onChangeText={setWhen}
          hint="Uses this device’s local time."
        />
      ) : null}
      <PrimaryButton icon="compose" disabled={saving} onPress={() => save().catch(() => undefined)}>
        {saving ? 'Saving…' : 'Tuck it into Lalab'}
      </PrimaryButton>
    </Screen>
  );
}
