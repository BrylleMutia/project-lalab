import type { RelationshipItem, SyncConflict } from '@/domain/types';

export type Reconciliation =
  | { kind: 'local'; item: RelationshipItem }
  | { kind: 'remote'; item: RelationshipItem }
  | { kind: 'conflict'; conflict: SyncConflict<RelationshipItem> };

function comparable(item: RelationshipItem) {
  const { syncState: _syncState, ...canonical } = item;
  return JSON.stringify(canonical);
}

export function reconcileVersion(
  local: RelationshipItem,
  remote: RelationshipItem,
): Reconciliation {
  if (local.syncState !== 'pending') {
    return { kind: 'remote', item: { ...remote, syncState: 'synced' } };
  }
  if (comparable(local) === comparable(remote)) {
    return { kind: 'remote', item: { ...remote, syncState: 'synced' } };
  }
  if (local.version > remote.version) {
    return { kind: 'local', item: local };
  }

  return {
    kind: 'conflict',
    conflict: {
      id: local.id,
      local,
      remote,
      detectedAt: new Date().toISOString(),
    },
  };
}

export const reconcileItem = reconcileVersion;
