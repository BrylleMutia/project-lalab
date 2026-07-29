import { initialLalabState } from '@/data/demo-data';
import type { RelationshipItem } from '@/domain/types';
import { selectThoughtfulAction } from '@/domain/thoughtful-action';

const base: RelationshipItem = {
  id: 'item',
  workspaceId: 'space',
  authorId: 'author',
  kind: 'mention',
  title: 'A detail',
  visibility: 'shared',
  status: 'open',
  version: 1,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
  syncState: 'synced',
};

describe('thoughtful action selection', () => {
  const now = new Date('2026-07-30T08:00:00.000Z');

  it('prioritizes a due promise over an upcoming event and saved idea', () => {
    const items: RelationshipItem[] = [
      { ...base, id: 'event', kind: 'event', startsAt: '2026-08-01T08:00:00.000Z' },
      { ...base, id: 'promise', kind: 'promise', title: 'Follow through', dueAt: now.toISOString() },
      { ...base, id: 'idea', kind: 'date_idea' },
    ];
    expect(selectThoughtfulAction(items, now)).toMatchObject({
      sourceItemId: 'promise',
      priority: 'promise',
      title: 'Follow through',
    });
  });

  it('uses an event inside seven days when no promise is due', () => {
    const result = selectThoughtfulAction(
      [{ ...base, id: 'event', kind: 'event', title: 'Big presentation', startsAt: '2026-08-02T08:00:00.000Z' }],
      now,
    );
    expect(result.priority).toBe('event');
    expect(result.sourceItemId).toBe('event');
  });

  it('never selects completed items', () => {
    expect(selectThoughtfulAction([{ ...base, status: 'completed' }], now).priority).toBe('fallback');
  });

  it('can select against the representative demo state', () => {
    expect(selectThoughtfulAction(initialLalabState.items).title).toBeTruthy();
  });
});
