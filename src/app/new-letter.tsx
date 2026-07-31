import * as Crypto from 'expo-crypto';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { BotanicalSprig } from '@/components/mail-garden';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import type {
  Letter,
  LetterAttachment,
  LetterMemorySource,
  RelationshipItem,
} from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import { pickAndUploadLetterPhoto } from '@/repositories/media-repository';

type SaveStatus = 'Saving' | 'Draft saved' | 'Offline draft' | 'Couldn’t save';

export default function NewLetterScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const theme = useTheme();
  const {
    state,
    partnerProfile,
    saveLetterDraft,
    sendLetter,
    deleteLetterDraft,
  } = useLalab();
  const [draft, setDraft] = React.useState<Letter>();
  const [subject, setSubject] = React.useState('');
  const [body, setBody] = React.useState('');
  const [attachments, setAttachments] = React.useState<LetterAttachment[]>([]);
  const [status, setStatus] = React.useState<SaveStatus>('Draft saved');
  const [busy, setBusy] = React.useState(false);
  const [showSchedule, setShowSchedule] = React.useState(false);
  const [showMemories, setShowMemories] = React.useState(false);
  const [scheduledFor, setScheduledFor] = React.useState(() => {
    const value = new Date();
    value.setDate(value.getDate() + 1);
    value.setHours(20, 0, 0, 0);
    return value;
  });
  const lastSaved = React.useRef('');
  const loadedId = React.useRef<string | undefined>(undefined);

  React.useEffect(() => {
    if (!id || loadedId.current === id) return;
    const existing = state.letters.find(
      (letter) =>
        letter.id === id &&
        letter.authorId === state.currentUserId &&
        ['draft', 'scheduled'].includes(letter.status),
    );
    if (!existing) return;
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted) return;
      loadedId.current = id;
      setDraft(existing);
      setSubject(existing.subject ?? '');
      setBody(existing.body);
      setAttachments(existing.attachments);
      if (existing.scheduledFor) {
        setScheduledFor(new Date(existing.scheduledFor));
        setShowSchedule(true);
      }
      lastSaved.current = JSON.stringify({
        subject: existing.subject ?? '',
        body: existing.body,
        attachments: existing.attachments.map((item) => [
          item.id,
          item.storagePath,
          item.snapshotText,
        ]),
      });
      setStatus(existing.syncState === 'pending' ? 'Offline draft' : 'Draft saved');
    });
    return () => {
      mounted = false;
    };
  }, [id, state.currentUserId, state.letters]);

  React.useEffect(() => {
    if (!subject.trim() && !body.trim() && !attachments.length) return;
    const signature = JSON.stringify({
      subject,
      body,
      attachments: attachments.map((item) => [item.id, item.storagePath, item.snapshotText]),
    });
    if (lastSaved.current === signature) return;
    const timeout = setTimeout(() => {
      saveLetterDraft({ ...(draft?.id ? { id: draft.id } : {}), subject, body, attachments })
        .then((saved) => {
          lastSaved.current = signature;
          setDraft(saved);
          setStatus(saved.syncState === 'pending' ? 'Offline draft' : 'Draft saved');
        })
        .catch(() => setStatus('Couldn’t save'));
    }, 650);
    return () => clearTimeout(timeout);
  }, [attachments, body, draft?.id, saveLetterDraft, subject]);

  async function ensureDraft() {
    if (!body.trim()) throw new Error('Write a few words before sealing the letter.');
    const saved = await saveLetterDraft({
      ...(draft?.id ? { id: draft.id } : {}),
      subject,
      body,
      attachments,
    });
    setDraft(saved);
    return saved;
  }

  async function sealAndSend() {
    try {
      setBusy(true);
      const saved = await ensureDraft();
      await sendLetter(saved.id);
      router.replace('/letters' as never);
    } catch (error) {
      Alert.alert('Couldn’t send the letter', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function scheduleSelectedTime() {
    try {
      setBusy(true);
      const saved = await ensureDraft();
      await sendLetter(
        saved.id,
        scheduledFor.toISOString(),
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
      Alert.alert('Letter scheduled', `It will be released ${scheduledFor.toLocaleString()}.`);
      router.replace('/letters' as never);
    } catch (error) {
      Alert.alert('Couldn’t schedule the letter', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCurrentDraft() {
    if (!draft || draft.status !== 'draft') return;
    try {
      setBusy(true);
      await deleteLetterDraft(draft.id);
      router.replace('/letters' as never);
    } catch (error) {
      Alert.alert(
        'Couldn’t delete the draft',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  function openAndroidSchedulePicker() {
    DateTimePickerAndroid.open({
      value: scheduledFor,
      mode: 'date',
      minimumDate: new Date(),
      onChange: (event, selectedDate) => {
        if (event.type !== 'set' || !selectedDate) return;
        const next = new Date(scheduledFor);
        next.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
        setScheduledFor(next);
        DateTimePickerAndroid.open({
          value: next,
          mode: 'time',
          onChange: (timeEvent, selectedTime) => {
            if (timeEvent.type !== 'set' || !selectedTime) return;
            const withTime = new Date(next);
            withTime.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);
            setScheduledFor(withTime);
          },
        });
      },
    });
  }

  function memorySource(item: RelationshipItem): LetterMemorySource | null {
    if (item.kind === 'mention') return 'mention';
    if (item.kind === 'profile_fact') return 'profile_fact';
    if (item.kind === 'bucket_item' || item.kind === 'date_idea') return 'bucket_item';
    if (item.kind === 'event') return 'event';
    if (item.kind === 'todo' && item.status === 'completed') return 'completed_todo';
    return null;
  }

  function attachMemory(item: RelationshipItem) {
    if (attachments.filter((entry) => entry.kind === 'memory_snapshot').length >= 3) {
      Alert.alert('Three memories already linked', 'Remove one before adding another.');
      return;
    }
    if (attachments.some((entry) => entry.sourceRecordId === item.id)) return;
    const source = memorySource(item);
    if (!source) return;
    const add = () => {
      setAttachments((current) => [
        ...current,
        {
          id: Crypto.randomUUID(),
          letterId: draft?.id ?? '',
          kind: 'memory_snapshot',
          memorySource: source,
          sourceRecordId: item.id,
          snapshotTitle: item.title,
          snapshotText: (item.detail || item.title).slice(0, 2000),
          createdAt: new Date().toISOString(),
        },
      ]);
      setStatus('Saving');
    };
    if (item.visibility === 'private') {
      Alert.alert(
        'Share this private snapshot?',
        'Only this title and excerpt will be disclosed after sending. The original record stays private.',
        [
          { text: 'Keep private', style: 'cancel' },
          { text: 'Link snapshot', onPress: add },
        ],
      );
    } else {
      add();
    }
  }

  const memoryCandidates = state.items.filter(
    (item) =>
      !item.deletedAt &&
      Boolean(memorySource(item)) &&
      (item.visibility === 'shared' || item.authorId === state.currentUserId),
  );

  async function addPhoto() {
    try {
      if (attachments.some((item) => item.kind === 'photo')) {
        Alert.alert('One photo per letter', 'Remove the current photo before choosing another.');
        return;
      }
      setBusy(true);
      const uploaded = await pickAndUploadLetterPhoto(state.currentUserId);
      if (!uploaded) return;
      setAttachments((current) => [
        ...current,
        {
          id: Crypto.randomUUID(),
          letterId: draft?.id ?? '',
          kind: 'photo',
          storagePath: uploaded.path,
          createdAt: new Date().toISOString(),
        },
      ]);
      setStatus('Saving');
    } catch (error) {
      Alert.alert('Couldn’t add the photo', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ alignItems: 'center', gap: Spacing.xs }}>
          <AppText variant="headline">New letter</AppText>
          <StatusChip label={status} tone={status === 'Couldn’t save' ? 'warning' : 'success'} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppText variant="title" style={{ flex: 1 }}>
            To: {partnerProfile?.displayName ?? 'Your person'} ♡
          </AppText>
          <BotanicalSprig align="right" size={64} />
        </View>
        <View
          style={{
            overflow: 'hidden',
            padding: Spacing.xl,
            gap: Spacing.lg,
            borderRadius: Radius.lg,
            backgroundColor: theme.envelopePink,
          }}>
          <View
            style={{
              minHeight: 380,
              padding: Spacing.xl,
              gap: Spacing.lg,
              borderRadius: Radius.md,
              backgroundColor: theme.paper,
            }}>
            <Field
              label="Subject (optional)"
              value={subject}
              onChangeText={(value) => {
                setSubject(value);
                setStatus('Saving');
              }}
              maxLength={120}
              placeholder="A little note for you"
            />
            <Field
              label="Your letter"
              value={body}
              onChangeText={(value) => {
                setBody(value);
                setStatus('Saving');
              }}
              maxLength={12000}
              multiline
              placeholder="Write what you want your person to hold onto…"
              style={{ minHeight: 220, fontFamily: 'Lora_400Regular', fontSize: 18, lineHeight: 29 }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <View style={{ flex: 1 }}>
              <SecondaryButton icon="camera" disabled={busy} onPress={() => addPhoto().catch(() => undefined)}>
                {attachments.some((item) => item.kind === 'photo') ? 'Photo added' : 'Add photo'}
              </SecondaryButton>
            </View>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                icon="plus"
                onPress={() => setShowMemories((value) => !value)}>
                Add memory
              </SecondaryButton>
            </View>
          </View>
        </View>
        {showMemories ? (
          <View style={{ gap: Spacing.sm }}>
            <AppText variant="title">Link up to three memory snapshots</AppText>
            <AppText color={theme.textSecondary}>
              The letter stores an immutable title and excerpt. It never grants access to the
              underlying private record.
            </AppText>
            {memoryCandidates.length ? (
              memoryCandidates.map((item) => (
                <PaperRow
                  key={item.id}
                  icon={item.visibility === 'private' ? 'lock' : 'note'}
                  title={item.title}
                  detail={item.detail}
                  meta={item.visibility === 'private' ? 'Private · confirmation required' : 'Shared'}
                  onPress={() => attachMemory(item)}
                  trailing={
                    attachments.some((entry) => entry.sourceRecordId === item.id) ? (
                      <StatusChip label="Linked" tone="success" />
                    ) : undefined
                  }
                />
              ))
            ) : (
              <AppText color={theme.textSecondary}>No eligible memories are available yet.</AppText>
            )}
            <TextButton onPress={() => setShowMemories(false)}>Done choosing memories</TextButton>
          </View>
        ) : null}
        {showSchedule ? (
          <View style={{ gap: Spacing.md }}>
            <AppText variant="title">Schedule delivery</AppText>
            <AppText color={theme.textSecondary}>
              {scheduledFor.toLocaleString()} · {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </AppText>
            {Platform.OS === 'ios' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md }}>
                <DateTimePicker
                  value={scheduledFor}
                  mode="date"
                  minimumDate={new Date()}
                  display="compact"
                  onChange={(_event, value) => {
                    if (!value) return;
                    const next = new Date(scheduledFor);
                    next.setFullYear(value.getFullYear(), value.getMonth(), value.getDate());
                    setScheduledFor(next);
                  }}
                />
                <DateTimePicker
                  value={scheduledFor}
                  mode="time"
                  display="compact"
                  onChange={(_event, value) => {
                    if (!value) return;
                    const next = new Date(scheduledFor);
                    next.setHours(value.getHours(), value.getMinutes(), 0, 0);
                    setScheduledFor(next);
                  }}
                />
              </View>
            ) : (
              <SecondaryButton onPress={openAndroidSchedulePicker}>Choose date and time</SecondaryButton>
            )}
            <PrimaryButton
              disabled={busy || !body.trim() || scheduledFor <= new Date()}
              onPress={() => scheduleSelectedTime().catch(() => undefined)}>
              Schedule this letter
            </PrimaryButton>
            <AppText variant="caption" color={theme.textSecondary}>
              If this offline request reaches Lalab after the intended time, it releases immediately.
            </AppText>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <View style={{ flex: 1 }}>
            <SecondaryButton
              icon="calendar"
              disabled={busy}
              onPress={() => {
                setShowSchedule((value) => !value);
                if (Platform.OS === 'android') openAndroidSchedulePicker();
              }}>
              Schedule
            </SecondaryButton>
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton disabled={busy || !body.trim()} onPress={() => sealAndSend().catch(() => undefined)}>
              Seal & send
            </PrimaryButton>
          </View>
        </View>
        <AppText variant="caption" color={theme.textSecondary} style={{ textAlign: 'center' }}>
          Notifications hide the subject, letter, photo, and linked memories by default.
        </AppText>
        {draft?.status === 'draft' ? (
          <TextButton
            destructive
            disabled={busy}
            onPress={() =>
              Alert.alert(
                'Delete this draft?',
                'The unsent letter and its uploaded photo will be removed.',
                [
                  { text: 'Keep draft', style: 'cancel' },
                  {
                    text: 'Delete draft',
                    style: 'destructive',
                    onPress: () => deleteCurrentDraft().catch(() => undefined),
                  },
                ],
              )
            }>
            Delete draft
          </TextButton>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
