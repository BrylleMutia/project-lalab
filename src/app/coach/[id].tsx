import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { hasImmediateSafetyRisk } from '@/domain/coach';
import type {
  CoachMessageAttachment,
  LetterMemorySource,
  RelationshipItem,
} from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function CoachThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { state, sendCoachMessage, deleteCoachThread } = useLalab();
  const thread = state.coachThreads.find((item) => item.id === id);
  const [message, setMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [showAttachments, setShowAttachments] = React.useState(false);
  const [attachments, setAttachments] = React.useState<CoachMessageAttachment[]>([]);

  if (!thread) {
    return (
      <Screen>
        <AppText variant="headline">This private thread isn’t available</AppText>
        <AppText color={theme.textSecondary}>
          It may have been deleted or it may belong to another account.
        </AppText>
        <SecondaryButton onPress={() => router.replace('/(tabs)/coach' as never)}>Back to Coach</SecondaryButton>
      </Screen>
    );
  }
  const activeThread = thread;

  async function send() {
    const content = message.trim();
    if (!content) return;
    setSending(true);
    setMessage('');
    try {
      await sendCoachMessage(activeThread.id, content, attachments);
      setAttachments([]);
    } catch (error) {
      Alert.alert('Coach couldn’t respond', error instanceof Error ? error.message : 'Please try again.');
      setMessage(content);
    } finally {
      setSending(false);
    }
  }

  function sourceType(item: RelationshipItem): LetterMemorySource | null {
    if (item.kind === 'mention') return 'mention';
    if (item.kind === 'profile_fact') return 'profile_fact';
    if (item.kind === 'bucket_item' || item.kind === 'date_idea') return 'bucket_item';
    if (item.kind === 'event') return 'event';
    if (item.kind === 'todo' && item.status === 'completed') return 'completed_todo';
    return null;
  }

  function selectAttachment(item: RelationshipItem) {
    if (attachments.length >= 5) {
      Alert.alert('Five attachments already selected', 'Remove one before adding another.');
      return;
    }
    if (attachments.some((entry) => entry.sourceRecordId === item.id)) return;
    const source = sourceType(item);
    if (!source) return;
    const add = () =>
      setAttachments((current) => [
        ...current,
        {
          id: Crypto.randomUUID(),
          messageId: '',
          sourceType: source,
          sourceRecordId: item.id,
          snapshotTitle: item.title,
          snapshotText: (item.detail || item.title).slice(0, 2000),
        },
      ]);
    if (item.visibility === 'private') {
      Alert.alert(
        'Send this private snapshot to DeepSeek?',
        'Only this selected title and excerpt will be attached. It does not become visible to your partner.',
        [
          { text: 'Keep private', style: 'cancel' },
          { text: 'Attach snapshot', onPress: add },
        ],
      );
    } else {
      add();
    }
  }

  const attachmentCandidates = state.items.filter(
    (item) =>
      !item.deletedAt &&
      Boolean(sourceType(item)) &&
      (item.visibility === 'shared' || item.authorId === state.currentUserId),
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <View style={{ gap: Spacing.xs }}>
          <StatusChip label="Private · only you" tone="rose" />
          <AppText variant="headline">{activeThread.title}</AppText>
          <AppText color={theme.textSecondary}>
            Coach sees this thread and only the records you deliberately attach. Nothing sends automatically.
          </AppText>
        </View>
        <View style={{ gap: Spacing.md }}>
          {activeThread.messages.map((entry) => (
            <View
              key={entry.id}
              style={{
                maxWidth: '92%',
                alignSelf: entry.role === 'user' ? 'flex-end' : 'flex-start',
                padding: Spacing.lg,
                gap: Spacing.xs,
                borderRadius: Radius.lg,
                backgroundColor: entry.role === 'user' ? theme.envelopePink : theme.paper,
              }}>
              {entry.status === 'pending' ? (
                <AppText color={theme.textSecondary}>Coach is considering your words…</AppText>
              ) : entry.status === 'failed' ? (
                <>
                  <AppText color={theme.error}>Coach couldn’t respond.</AppText>
                  <AppText variant="caption" color={theme.textSecondary}>{entry.errorCode}</AppText>
                </>
              ) : (
                <AppText variant={entry.role === 'assistant' ? 'letter' : 'body'}>{entry.content}</AppText>
              )}
            </View>
          ))}
        </View>
        <Field
          label="What would you like to think through?"
          value={message}
          onChangeText={setMessage}
          maxLength={4000}
          multiline
          placeholder="Write only what you are comfortable sending to DeepSeek…"
          hint={`${message.length}/4,000 · obvious immediate-danger text stays out of the normal generation path`}
        />
        {hasImmediateSafetyRisk(message) ? (
          <View style={{ padding: Spacing.lg, gap: Spacing.sm, borderRadius: Radius.md, backgroundColor: theme.roseWash }}>
            <AppText variant="bodyStrong">Your safety comes first</AppText>
            <AppText color={theme.textSecondary}>
              This message will not be sent through the normal Coach path. Lalab will show deterministic safety guidance.
            </AppText>
          </View>
        ) : null}
        <PrimaryButton disabled={sending || !message.trim()} onPress={() => send().catch(() => undefined)}>
          {sending ? 'Sending privately…' : 'Send to Coach'}
        </PrimaryButton>
        <SecondaryButton onPress={() => setShowAttachments((value) => !value)}>
          {attachments.length ? `${attachments.length} context item${attachments.length === 1 ? '' : 's'} selected` : 'Attach selected context'}
        </SecondaryButton>
        {showAttachments ? (
          <View style={{ gap: Spacing.sm }}>
            <AppText variant="title">Explicit Coach context</AppText>
            <AppText color={theme.textSecondary}>
              The server rechecks every source record. Partner-private records, unrevealed
              check-ins, Coach threads, and Papa Jack sessions never appear here.
            </AppText>
            {attachmentCandidates.map((item) => (
              <PaperRow
                key={item.id}
                icon={item.visibility === 'private' ? 'lock' : 'note'}
                title={item.title}
                detail={item.detail}
                meta={item.visibility}
                onPress={() => selectAttachment(item)}
                trailing={
                  attachments.some((entry) => entry.sourceRecordId === item.id) ? (
                    <StatusChip label="Selected" tone="success" />
                  ) : undefined
                }
              />
            ))}
            <TextButton onPress={() => setShowAttachments(false)}>Done choosing context</TextButton>
          </View>
        ) : null}
        <AppText variant="caption" color={theme.textSecondary} style={{ textAlign: 'center' }}>
          Guidance, not professional care. AI-generated responses may be incomplete or mistaken.
        </AppText>
        <TextButton
          destructive
          onPress={() =>
            Alert.alert(
              'Delete this Lalab thread?',
              'This removes Lalab’s stored copy. It cannot promise immediate removal from DeepSeek’s transient cache.',
              [
                { text: 'Keep thread', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => {
                    deleteCoachThread(activeThread.id);
                    router.replace('/(tabs)/coach' as never);
                  },
                },
              ],
            )
          }>
          Delete private thread
        </TextButton>
      </Screen>
    </KeyboardAvoidingView>
  );
}
