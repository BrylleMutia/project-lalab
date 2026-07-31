import NetInfo from '@react-native-community/netinfo';
import * as Crypto from 'expo-crypto';
import React, { type PropsWithChildren } from 'react';

import { completeCheckIn, setCheckInNextStep, submitCheckIn, withdrawCheckIn } from '@/domain/check-in';
import type {
  CaptureInput,
  CheckInInput,
  CoachMessage,
  CoachMessageAttachment,
  CoachMode,
  DailyFeeling,
  LalabState,
  Letter,
  LetterDraftInput,
  MemberProfile,
  NotificationPreferences,
  ReflectionInput,
  RelationshipItem,
} from '@/domain/types';
import { transitionLetter } from '@/domain/letters';
import { deterministicSafetyResponse, hasImmediateSafetyRisk, validateCoachMessage } from '@/domain/coach';
import { initialLalabState } from '@/data/demo-data';
import { createEmptyState } from '@/data/empty-state';
import {
  enqueueOutbox,
  loadState,
  removeOutboxForRecord,
  saveState,
} from '@/lib/local-database';
import { supabase } from '@/lib/supabase';
import { flushOutbox } from '@/lib/sync-engine';
import { useAuth } from '@/providers/auth-provider';
import {
  completeServerCheckIn,
  pullCanonicalState,
  setServerCheckInNextStep,
  withdrawServerCheckIn,
} from '@/repositories/state-repository';
import {
  COACH_POLICY_VERSION,
  deleteCoachThreadRecord,
  persistCoachConsent,
  persistCoachRevocation,
  requestCoachResponse,
} from '@/repositories/coach-repository';

type LalabContextValue = {
  state: LalabState;
  currentProfile: MemberProfile;
  partnerProfile: MemberProfile | undefined;
  addItem: (input: CaptureInput) => Promise<RelationshipItem>;
  completeItem: (id: string) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  snoozeItem: (id: string, days?: number) => Promise<void>;
  saveLetterDraft: (input: LetterDraftInput) => Promise<Letter>;
  sendLetter: (id: string, scheduledFor?: string, timezone?: string) => Promise<void>;
  deleteLetterDraft: (id: string) => Promise<void>;
  cancelLetter: (id: string) => Promise<void>;
  markLetterRead: (id: string) => Promise<void>;
  setDailyFeeling: (feeling: DailyFeeling) => void;
  addReflection: (input: ReflectionInput) => void;
  submitCurrentCheckIn: (input: CheckInInput) => void;
  withdrawCurrentCheckIn: () => void;
  simulatePartnerCheckIn: () => void;
  setNextStep: (value: string) => void;
  completeCurrentCheckIn: () => void;
  updateNotificationPreferences: (value: Partial<NotificationPreferences>) => void;
  updateCurrentProfile: (value: Partial<MemberProfile>) => void;
  setBiometricLockEnabled: (value: boolean) => void;
  acceptCoachConsent: () => void;
  revokeCoachConsent: () => void;
  createCoachThread: (mode: CoachMode) => string;
  sendCoachMessage: (
    threadId: string,
    content: string,
    attachments?: CoachMessageAttachment[],
  ) => Promise<void>;
  deleteCoachThread: (threadId: string) => void;
  refresh: () => Promise<void>;
};

const LalabContext = React.createContext<LalabContextValue | null>(null);

function activeState(value: LalabState): LalabState {
  const fallback = createEmptyState(value.currentUserId);
  return {
    ...fallback,
    ...value,
    letters: value.letters ?? [],
    calendarConnection: value.calendarConnection ?? fallback.calendarConnection,
    calendarExports: value.calendarExports ?? [],
    coachConsent: value.coachConsent ?? fallback.coachConsent,
    coachThreads: value.coachThreads ?? [],
    hydrated: true,
  };
}

export function LalabProvider({ children }: PropsWithChildren) {
  const { isDemo, session } = useAuth();
  const [state, setState] = React.useState<LalabState>(initialLalabState);

  React.useEffect(() => {
    let mounted = true;
    if (!isDemo && !session) {
      Promise.resolve().then(() => {
        if (mounted) setState(createEmptyState('signed-out'));
      });
      return () => {
        mounted = false;
      };
    }
    const userId = isDemo ? initialLalabState.currentUserId : session!.user.id;
    const email = session?.user.email ?? '';
    const fallback = isDemo ? initialLalabState : createEmptyState(userId, email);
    loadState()
      .then((stored) => {
        if (mounted) {
          const usableStored = stored?.currentUserId === userId ? stored : null;
          setState(activeState(usableStored ?? fallback));
        }
        if (!isDemo) {
          return pullCanonicalState(userId, email).then((canonical) => {
            if (mounted && canonical) setState(canonical);
          });
        }
      })
      .catch(() => {
        if (mounted) setState(activeState(fallback));
      });
    return () => {
      mounted = false;
    };
  }, [isDemo, session]);

  React.useEffect(() => {
    if (!state.hydrated) return;
    saveState(state).catch(() => undefined);
  }, [state]);

  React.useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((network) => {
      if (network.isConnected) flushOutbox().catch(() => undefined);
    });
    return unsubscribe;
  }, []);

  const refresh = React.useCallback(async () => {
    if (isDemo || !session) return;
    const canonical = await pullCanonicalState(session.user.id, session.user.email ?? '');
    if (canonical) setState(canonical);
  }, [isDemo, session]);

  React.useEffect(() => {
    const client = supabase;
    if (isDemo || !session || !client || state.workspace.id === 'unpaired') return;
    const channel = client
      .channel(`workspace:${state.workspace.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'relationship_items', filter: `workspace_id=eq.${state.workspace.id}` },
        () => refresh().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'check_ins', filter: `workspace_id=eq.${state.workspace.id}` },
        () => refresh().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'letters', filter: `workspace_id=eq.${state.workspace.id}` },
        () => refresh().catch(() => undefined),
      )
      .subscribe();
    return () => {
      client.removeChannel(channel).catch(() => undefined);
    };
  }, [isDemo, refresh, session, state.workspace.id]);

  const currentProfile =
    state.profiles.find((profile) => profile.id === state.currentUserId) ?? state.profiles[0]!;
  const partnerProfile = state.profiles.find((profile) => profile.id !== state.currentUserId);

  const value = React.useMemo<LalabContextValue>(
    () => ({
      state,
      currentProfile,
      partnerProfile,
      async addItem(input) {
        const timestamp = new Date().toISOString();
        const item: RelationshipItem = {
          id: Crypto.randomUUID(),
          workspaceId: state.workspace.id,
          authorId: state.currentUserId,
          kind: input.kind,
          title: input.title.trim(),
          visibility: input.kind === 'profile_fact' ? 'shared' : input.visibility,
          status: 'open',
          version: 1,
          createdAt: timestamp,
          updatedAt: timestamp,
          syncState: 'pending',
          ...(input.detail?.trim() ? { detail: input.detail.trim() } : {}),
          ...(input.startsAt ? { startsAt: input.startsAt } : {}),
          ...(input.dueAt ? { dueAt: input.dueAt } : {}),
          ...(input.subjectId ? { subjectId: input.subjectId } : {}),
          ...(input.assigneeId ? { assigneeId: input.assigneeId } : {}),
          ...(input.assigneeMode ? { assigneeMode: input.assigneeMode } : {}),
          ...(input.bucketCategory ? { bucketCategory: input.bucketCategory } : {}),
          ...(input.sourceItemId ? { sourceItemId: input.sourceItemId } : {}),
          ...(input.coverPath ? { coverPath: input.coverPath } : {}),
        };
        setState((current) => ({ ...current, items: [item, ...current.items] }));
        await enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'relationship_items',
          operation: 'upsert',
          payload: item,
          createdAt: timestamp,
          attempts: 0,
        });
        flushOutbox().catch(() => undefined);
        return item;
      },
      async completeItem(id) {
        let changed: RelationshipItem | undefined;
        setState((current) => ({
          ...current,
          items: current.items.map((item) => {
            if (item.id !== id) return item;
            changed = {
              ...item,
              status: 'completed',
              version: item.version + 1,
              updatedAt: new Date().toISOString(),
              syncState: 'pending',
            };
            return changed;
          }),
        }));
        if (changed) {
          await enqueueOutbox({
            id: Crypto.randomUUID(),
            tableName: 'relationship_items',
            operation: 'upsert',
            payload: changed,
            createdAt: new Date().toISOString(),
            attempts: 0,
          });
        }
      },
      async deleteItem(id) {
        const deletedAt = new Date().toISOString();
        let changed: RelationshipItem | undefined;
        setState((current) => ({
          ...current,
          items: current.items.map((item) => {
            if (item.id !== id) return item;
            changed = {
              ...item,
              deletedAt,
              version: item.version + 1,
              updatedAt: deletedAt,
              syncState: 'pending',
            };
            return changed;
          }),
        }));
        if (changed) {
          await enqueueOutbox({
            id: Crypto.randomUUID(),
            tableName: 'relationship_items',
            operation: 'delete',
            payload: changed,
            createdAt: deletedAt,
            attempts: 0,
          });
          flushOutbox().catch(() => undefined);
        }
      },
      async snoozeItem(id, days = 1) {
        const snoozedUntil = new Date();
        snoozedUntil.setDate(snoozedUntil.getDate() + days);
        setState((current) => ({
          ...current,
          items: current.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'snoozed',
                  snoozedUntil: snoozedUntil.toISOString(),
                  version: item.version + 1,
                  updatedAt: new Date().toISOString(),
                  syncState: 'pending',
                }
              : item,
          ),
        }));
      },
      async saveLetterDraft(input) {
        const timestamp = new Date().toISOString();
        const existing = input.id ? state.letters.find((letter) => letter.id === input.id) : undefined;
        if (existing && ['sent', 'delivered', 'read'].includes(existing.status)) {
          throw new Error('Sent letters cannot be edited.');
        }
        const recipientId = partnerProfile?.id;
        if (!recipientId) throw new Error('Link your partner before writing a letter.');
        const letter: Letter = {
          id: existing?.id ?? Crypto.randomUUID(),
          workspaceId: state.workspace.id,
          authorId: state.currentUserId,
          recipientId,
          body: input.body,
          status: existing?.status === 'scheduled' ? 'scheduled' : 'draft',
          version: existing ? existing.version + 1 : 1,
          createdAt: existing?.createdAt ?? timestamp,
          updatedAt: timestamp,
          attachments: input.attachments ?? existing?.attachments ?? [],
          syncState: 'pending',
          ...(input.subject?.trim() ? { subject: input.subject.trim() } : {}),
          ...(input.scheduledFor ? { scheduledFor: input.scheduledFor } : {}),
          ...(input.scheduledTimezone ? { scheduledTimezone: input.scheduledTimezone } : {}),
        };
        setState((current) => ({
          ...current,
          letters: existing
            ? current.letters.map((item) => (item.id === letter.id ? letter : item))
            : [letter, ...current.letters],
        }));
        await enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'letters',
          operation: 'upsert',
          payload: letter,
          createdAt: timestamp,
          attempts: 0,
        });
        flushOutbox().catch(() => undefined);
        return letter;
      },
      async sendLetter(id, scheduledFor, timezone) {
        const timestamp = new Date().toISOString();
        const existing = state.letters.find((letter) => letter.id === id);
        if (!existing) throw new Error('Letter not found.');
        const changed: Letter = scheduledFor
          ? {
              ...existing,
              status: 'scheduled',
              scheduledFor,
              version: existing.version + 1,
              updatedAt: timestamp,
              syncState: 'pending',
              ...(timezone ? { scheduledTimezone: timezone } : {}),
            }
          : transitionLetter(existing, 'sent', timestamp);
        setState((current) => ({
          ...current,
          letters: current.letters.map((letter) => (letter.id === id ? changed : letter)),
        }));
        await enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'letters',
          operation: 'upsert',
          payload: changed,
          createdAt: timestamp,
          attempts: 0,
        });
        flushOutbox().catch(() => undefined);
      },
      async deleteLetterDraft(id) {
        const existing = state.letters.find(
          (letter) =>
            letter.id === id &&
            letter.authorId === state.currentUserId &&
            letter.status === 'draft',
        );
        if (!existing) throw new Error('Only an unsent draft can be deleted.');
        await removeOutboxForRecord('letters', id);
        setState((current) => ({
          ...current,
          letters: current.letters.filter((letter) => letter.id !== id),
        }));
        await enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'letters',
          operation: 'delete',
          payload: {
            id,
            storagePaths: existing.attachments
              .filter((attachment) => attachment.kind === 'photo' && attachment.storagePath)
              .map((attachment) => attachment.storagePath!),
          },
          createdAt: new Date().toISOString(),
          attempts: 0,
        });
        flushOutbox().catch(() => undefined);
      },
      async cancelLetter(id) {
        const timestamp = new Date().toISOString();
        const existing = state.letters.find((letter) => letter.id === id);
        if (!existing) return;
        const changed = transitionLetter(existing, 'cancelled', timestamp);
        setState((current) => ({
          ...current,
          letters: current.letters.map((letter) => (letter.id === id ? changed : letter)),
        }));
        await enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'letters',
          operation: 'upsert',
          payload: changed,
          createdAt: timestamp,
          attempts: 0,
        });
        flushOutbox().catch(() => undefined);
      },
      async markLetterRead(id) {
        const timestamp = new Date().toISOString();
        const existing = state.letters.find(
          (letter) => letter.id === id && letter.recipientId === state.currentUserId,
        );
        if (!existing || existing.status === 'read') return;
        const changed = transitionLetter(existing, 'read', timestamp);
        setState((current) => ({
          ...current,
          letters: current.letters.map((letter) => (letter.id === id ? changed : letter)),
        }));
        await enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'letters',
          operation: 'upsert',
          payload: changed,
          createdAt: timestamp,
          attempts: 0,
        });
        flushOutbox().catch(() => undefined);
      },
      setDailyFeeling(feeling) {
        const today = new Date().toISOString().slice(0, 10);
        const existing = state.reflections.find(
          (reflection) =>
            reflection.authorId === state.currentUserId &&
            reflection.createdAt.slice(0, 10) === today,
        );
        const timestamp = new Date().toISOString();
        const reflection = existing
          ? { ...existing, feeling, syncState: 'pending' as const }
          : {
              id: Crypto.randomUUID(),
              workspaceId: state.workspace.id,
              authorId: state.currentUserId,
              feeling,
              feltGood: '',
              needsAttention: '',
              nextIntention: '',
              createdAt: timestamp,
              syncState: 'pending' as const,
            };
        setState((current) => ({
          ...current,
          reflections: existing
            ? current.reflections.map((item) => (item.id === reflection.id ? reflection : item))
            : [reflection, ...current.reflections],
        }));
        enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'daily_reflections',
          operation: 'upsert',
          payload: reflection,
          createdAt: timestamp,
          attempts: 0,
        }).catch(() => undefined);
      },
      addReflection(input) {
        const reflection = {
          id: Crypto.randomUUID(),
          workspaceId: state.workspace.id,
          authorId: state.currentUserId,
          ...input,
          createdAt: new Date().toISOString(),
          syncState: 'pending' as const,
        };
        setState((current) => ({
          ...current,
          reflections: [reflection, ...current.reflections],
        }));
        enqueueOutbox({
          id: Crypto.randomUUID(),
          tableName: 'daily_reflections',
          operation: 'upsert',
          payload: reflection,
          createdAt: reflection.createdAt,
          attempts: 0,
        }).catch(() => undefined);
      },
      submitCurrentCheckIn(input) {
        const pendingCheckIn = state.checkIn;
        setState((current) => ({
          ...current,
          checkIn: submitCheckIn(
            current.checkIn,
            current.workspace.memberIds,
            current.currentUserId,
            input,
          ),
        }));
        if (!isDemo && session) {
          enqueueOutbox({
            id: Crypto.randomUUID(),
            tableName: 'check_ins',
            operation: 'upsert',
            payload: { checkIn: pendingCheckIn, response: input },
            createdAt: new Date().toISOString(),
            attempts: 0,
          })
            .then(flushOutbox)
            .then(refresh)
            .catch(() => undefined);
        }
      },
      withdrawCurrentCheckIn() {
        setState((current) => ({
          ...current,
          checkIn: withdrawCheckIn(current.checkIn, current.currentUserId),
        }));
        if (!isDemo) withdrawServerCheckIn(state.checkIn.id).then(refresh).catch(() => undefined);
      },
      simulatePartnerCheckIn() {
        const partnerId = state.workspace.memberIds.find((id) => id !== state.currentUserId);
        if (!partnerId) return;
        setState((current) => ({
          ...current,
          checkIn: submitCheckIn(current.checkIn, current.workspace.memberIds, partnerId, {
            feltGood: 'We made time to be present even during a busy week.',
            needsAttention: 'I want us to make plans before the weekend arrives.',
            nextWeek: 'One screen-free dinner and a slow Saturday morning.',
          }),
        }));
      },
      setNextStep(nextStep) {
        setState((current) => ({
          ...current,
          checkIn: setCheckInNextStep(current.checkIn, nextStep),
        }));
        if (!isDemo) setServerCheckInNextStep(state.checkIn.id, nextStep).then(refresh).catch(() => undefined);
      },
      completeCurrentCheckIn() {
        setState((current) => ({
          ...current,
          checkIn: completeCheckIn(current.checkIn),
        }));
        if (!isDemo) completeServerCheckIn(state.checkIn.id).then(refresh).catch(() => undefined);
      },
      updateNotificationPreferences(preferences) {
        setState((current) => ({
          ...current,
          notificationPreferences: { ...current.notificationPreferences, ...preferences },
        }));
      },
      updateCurrentProfile(profile) {
        setState((current) => ({
          ...current,
          profiles: current.profiles.map((item) =>
            item.id === current.currentUserId ? { ...item, ...profile, id: item.id } : item,
          ),
        }));
        if (!isDemo && supabase) {
          const next = { ...currentProfile, ...profile };
          supabase
            .from('profiles')
            .update({
              display_name: next.displayName,
              favorites: next.favorites,
              preferences: next.preferences,
              stressors: next.stressors,
              preferred_support: next.preferredSupport,
              important_people: next.importantPeople,
              updated_at: new Date().toISOString(),
            })
            .eq('id', state.currentUserId)
            .then(() => undefined);
        }
      },
      setBiometricLockEnabled(biometricLockEnabled) {
        setState((current) => ({ ...current, biometricLockEnabled }));
      },
      acceptCoachConsent() {
        setState((current) => ({
          ...current,
          coachConsent: {
            provider: 'deepseek',
            policyVersion: COACH_POLICY_VERSION,
            acceptedAt: new Date().toISOString(),
          },
        }));
        if (!isDemo) persistCoachConsent(state.currentUserId).then(refresh).catch(() => undefined);
      },
      revokeCoachConsent() {
        setState((current) => ({
          ...current,
          coachConsent: {
            ...current.coachConsent,
            revokedAt: new Date().toISOString(),
          },
        }));
        if (!isDemo) persistCoachRevocation(state.currentUserId).then(refresh).catch(() => undefined);
      },
      createCoachThread(mode) {
        const id = Crypto.randomUUID();
        const timestamp = new Date().toISOString();
        const titles: Record<CoachMode, string> = {
          cool_down: 'Cool down',
          understand: 'Understand what I’m feeling',
          perspective: 'See another perspective',
          prepare_message: 'Prepare what I want to say',
          disagreement: 'Think through a disagreement',
        };
        setState((current) => ({
          ...current,
          coachThreads: [
            {
              id,
              workspaceId: current.workspace.id,
              ownerId: current.currentUserId,
              mode,
              title: titles[mode],
              messages: [],
              createdAt: timestamp,
              updatedAt: timestamp,
            },
            ...current.coachThreads,
          ],
        }));
        return id;
      },
      async sendCoachMessage(threadId, content, attachments = []) {
        const thread = state.coachThreads.find((item) => item.id === threadId);
        if (!thread) throw new Error('Coach thread not found.');
        if (!state.coachConsent.acceptedAt || state.coachConsent.revokedAt) {
          throw new Error('Accept the Coach privacy disclosure before sending.');
        }
        const validatedContent = validateCoachMessage(content);
        const timestamp = new Date().toISOString();
        const userMessage: CoachMessage = {
          id: Crypto.randomUUID(),
          threadId,
          role: 'user',
          content: validatedContent,
          status: 'complete',
          attachments,
          createdAt: timestamp,
        };
        const pendingId = Crypto.randomUUID();
        const pending: CoachMessage = {
          id: pendingId,
          threadId,
          role: 'assistant',
          content: '',
          status: 'pending',
          attachments: [],
          createdAt: timestamp,
        };
        setState((current) => ({
          ...current,
          coachThreads: current.coachThreads.map((item) =>
            item.id === threadId
              ? { ...item, messages: [...item.messages, userMessage, pending], updatedAt: timestamp }
              : item,
          ),
        }));
        if (hasImmediateSafetyRisk(validatedContent)) {
          setState((current) => ({
            ...current,
            coachThreads: current.coachThreads.map((item) =>
              item.id === threadId
                ? {
                    ...item,
                    messages: item.messages.map((message) =>
                      message.id === pendingId
                        ? {
                            ...message,
                            content: deterministicSafetyResponse,
                            status: 'blocked',
                          }
                        : message,
                    ),
                    updatedAt: new Date().toISOString(),
                  }
                : item,
            ),
          }));
          return;
        }
        try {
          const response = await requestCoachResponse({
            threadId,
            mode: thread.mode,
            content: userMessage.content,
            attachments,
            idempotencyKey: pendingId,
          });
          setState((current) => ({
            ...current,
            coachThreads: current.coachThreads.map((item) =>
              item.id === threadId
                ? {
                    ...item,
                    messages: item.messages.map((message) =>
                      message.id === pendingId
                        ? {
                            ...message,
                            content: response.reply,
                            status: response.riskLevel === 'urgent' ? 'blocked' : 'complete',
                          }
                        : message,
                    ),
                    updatedAt: new Date().toISOString(),
                  }
                : item,
            ),
          }));
        } catch (error) {
          setState((current) => ({
            ...current,
            coachThreads: current.coachThreads.map((item) =>
              item.id === threadId
                ? {
                    ...item,
                    messages: item.messages.map((message) =>
                      message.id === pendingId
                        ? {
                            ...message,
                            status: 'failed',
                            errorCode: error instanceof Error ? error.message : 'Coach could not respond.',
                          }
                        : message,
                    ),
                  }
                : item,
            ),
          }));
          throw error;
        }
      },
      deleteCoachThread(threadId) {
        setState((current) => ({
          ...current,
          coachThreads: current.coachThreads.filter((thread) => thread.id !== threadId),
        }));
        if (!isDemo) deleteCoachThreadRecord(threadId).catch(() => undefined);
      },
      refresh,
    }),
    [currentProfile, isDemo, partnerProfile, refresh, session, state],
  );

  return <LalabContext value={value}>{children}</LalabContext>;
}

export function useLalab() {
  const value = React.use(LalabContext);
  if (!value) throw new Error('useLalab must be used inside LalabProvider.');
  return value;
}
