import * as Crypto from 'expo-crypto';
import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip, TextButton } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import type { RelationshipItem } from '@/domain/types';
import {
  enqueueOutbox,
  listOutbox,
  removeOutbox,
  type OutboxOperation,
} from '@/lib/local-database';
import { flushOutbox } from '@/lib/sync-engine';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

type Issue = OutboxOperation & { remote?: RelationshipItem };

function fromServer(row: Record<string, unknown>): RelationshipItem {
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    authorId: String(row.author_id),
    kind: row.kind as RelationshipItem['kind'],
    title: String(row.title),
    ...(row.detail ? { detail: String(row.detail) } : {}),
    visibility: row.visibility as RelationshipItem['visibility'],
    status: row.status as RelationshipItem['status'],
    version: Number(row.version),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    syncState: 'synced',
  };
}

export default function SyncStatusScreen() {
  const theme = useTheme();
  const { refresh } = useLalab();
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    const operations = await listOutbox();
    const pending = operations.filter((operation) => operation.attempts > 0);
    const hydrated = await Promise.all(
      pending.map(async (operation): Promise<Issue> => {
        if (!supabase || operation.tableName !== 'relationship_items') return operation;
        const local = operation.payload as RelationshipItem;
        const { data } = await supabase.from('relationship_items').select('*').eq('id', local.id).maybeSingle();
        return data ? { ...operation, remote: fromServer(data as Record<string, unknown>) } : operation;
      }),
    );
    setIssues(hydrated);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    Promise.resolve()
      .then(load)
      .catch(() => setLoading(false));
  }, [load]);

  async function retry() {
    await flushOutbox();
    await load();
    await refresh();
  }

  async function keepMine(issue: Issue) {
    if (!issue.remote || issue.tableName !== 'relationship_items') return;
    const local = issue.payload as RelationshipItem;
    await removeOutbox(issue.id);
    await enqueueOutbox({
      ...issue,
      id: Crypto.randomUUID(),
      attempts: 0,
      payload: {
        ...local,
        version: issue.remote.version + 1,
        updatedAt: new Date().toISOString(),
        syncState: 'pending',
      },
    });
    await retry();
  }

  async function keepRemote(issue: Issue) {
    await removeOutbox(issue.id);
    await refresh();
    await load();
  }

  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="headline">Nothing is silently discarded</AppText>
        <AppText color={theme.textSecondary}>
          Failed operations stay in the encrypted outbox. When both copies exist, choose which text to keep.
        </AppText>
      </View>
      {issues.map((issue) => {
        const local = issue.payload as Partial<RelationshipItem>;
        return (
          <View key={issue.id} style={{ gap: Spacing.md }}>
            <PaperRow
              icon="note"
              title={local.title ?? issue.tableName}
              detail={local.detail}
              meta={`${issue.attempts} failed attempt${issue.attempts === 1 ? '' : 's'}`}
              trailing={<StatusChip label={issue.remote ? 'Needs review' : 'Couldn’t sync'} tone="warning" />}
            />
            {issue.remote ? (
              <>
                <PaperRow icon="lock" title="Your pending copy" detail={local.detail ?? local.title} />
                <PaperRow
                  icon="people"
                  title="Current shared copy"
                  detail={issue.remote.detail ?? issue.remote.title}
                />
                <PrimaryButton onPress={() => keepMine(issue).catch(() => undefined)}>Keep my copy</PrimaryButton>
                <TextButton
                  onPress={() =>
                    Alert.alert('Use the current shared copy?', 'Your pending edit will be removed from this device.', [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Use shared copy',
                        onPress: () => keepRemote(issue).catch(() => undefined),
                      },
                    ])
                  }>
                  Use shared copy
                </TextButton>
              </>
            ) : null}
          </View>
        );
      })}
      {!loading && !issues.length ? (
        <View style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: 40 }}>
          <StatusChip label="All caught up" tone="success" />
          <AppText color={theme.textSecondary}>There are no failed outbox operations.</AppText>
        </View>
      ) : null}
      <PrimaryButton onPress={() => retry().catch(() => undefined)}>Retry pending changes</PrimaryButton>
    </Screen>
  );
}
