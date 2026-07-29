import NetInfo from '@react-native-community/netinfo';
import * as Crypto from 'expo-crypto';
import React, { type PropsWithChildren } from 'react';

import { completeCheckIn, setCheckInNextStep, submitCheckIn, withdrawCheckIn } from '@/domain/check-in';
import type {
  CaptureInput,
  CheckInInput,
  LalabState,
  MemberProfile,
  NotificationPreferences,
  ReflectionInput,
  RelationshipItem,
} from '@/domain/types';
import { initialLalabState } from '@/data/demo-data';
import { createEmptyState } from '@/data/empty-state';
import { enqueueOutbox, loadState, saveState } from '@/lib/local-database';
import { supabase } from '@/lib/supabase';
import { flushOutbox } from '@/lib/sync-engine';
import { useAuth } from '@/providers/auth-provider';
import {
  completeServerCheckIn,
  pullCanonicalState,
  setServerCheckInNextStep,
  withdrawServerCheckIn,
} from '@/repositories/state-repository';

type LalabContextValue = {
  state: LalabState;
  currentProfile: MemberProfile;
  partnerProfile: MemberProfile | undefined;
  addItem: (input: CaptureInput) => Promise<RelationshipItem>;
  completeItem: (id: string) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  snoozeItem: (id: string, days?: number) => Promise<void>;
  addReflection: (input: ReflectionInput) => void;
  submitCurrentCheckIn: (input: CheckInInput) => void;
  withdrawCurrentCheckIn: () => void;
  simulatePartnerCheckIn: () => void;
  setNextStep: (value: string) => void;
  completeCurrentCheckIn: () => void;
  updateNotificationPreferences: (value: Partial<NotificationPreferences>) => void;
  updateCurrentProfile: (value: Partial<MemberProfile>) => void;
  setBiometricLockEnabled: (value: boolean) => void;
  refresh: () => Promise<void>;
};

const LalabContext = React.createContext<LalabContextValue | null>(null);

function activeState(value: LalabState): LalabState {
  return { ...value, hydrated: true };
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
