import { reconcileVersion } from '@/domain/sync';
import type { RelationshipItem } from '@/domain/types';

const item: RelationshipItem = {
  id: 'item',
  workspaceId: 'space',
  authorId: 'a',
  kind: 'mention',
  title: 'Original',
  visibility: 'shared',
  status: 'open',
  version: 2,
  createdAt: '2026-07-01T00:00:00Z',
  updatedAt: '2026-07-02T00:00:00Z',
  syncState: 'pending',
};

describe('version reconciliation', () => {
  it('retains both copies when equal-version text differs', () => {
    const result = reconcileVersion(item, { ...item, title: 'Partner edit', syncState: 'synced' });
    expect(result.kind).toBe('conflict');
    if (result.kind === 'conflict') {
      expect(result.conflict.local.title).toBe('Original');
      expect(result.conflict.remote.title).toBe('Partner edit');
    }
  });

  it('keeps both copies when a newer remote version races a pending local edit', () => {
    const result = reconcileVersion(item, { ...item, version: 3, title: 'Newer', syncState: 'synced' });
    expect(result.kind).toBe('conflict');
  });

  it('accepts a newer remote version when there is no pending local edit', () => {
    const result = reconcileVersion(
      { ...item, syncState: 'synced' },
      { ...item, version: 3, title: 'Newer', syncState: 'synced' },
    );
    expect(result.kind).toBe('remote');
  });
});
