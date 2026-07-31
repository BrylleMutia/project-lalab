import { canTransitionLetter, isLetterImmutable, transitionLetter } from '@/domain/letters';
import type { Letter } from '@/domain/types';

const draft: Letter = {
  id: 'letter',
  workspaceId: 'workspace',
  authorId: 'a',
  recipientId: 'b',
  body: 'A small note',
  status: 'draft',
  version: 1,
  createdAt: '2026-07-30T00:00:00.000Z',
  updatedAt: '2026-07-30T00:00:00.000Z',
  attachments: [],
  syncState: 'synced',
};

describe('letter lifecycle', () => {
  it('allows sending or scheduling only from an unreleased state', () => {
    expect(canTransitionLetter('draft', 'sent')).toBe(true);
    expect(canTransitionLetter('scheduled', 'cancelled')).toBe(true);
    expect(canTransitionLetter('sent', 'cancelled')).toBe(false);
  });

  it('records monotonic receipt timestamps', () => {
    const sent = transitionLetter(draft, 'sent', '2026-07-30T01:00:00.000Z');
    const delivered = transitionLetter(sent, 'delivered', '2026-07-30T01:01:00.000Z');
    const read = transitionLetter(delivered, 'read', '2026-07-30T01:02:00.000Z');
    expect(sent.sentAt).toBe('2026-07-30T01:00:00.000Z');
    expect(delivered.deliveredAt).toBe('2026-07-30T01:01:00.000Z');
    expect(read.readAt).toBe('2026-07-30T01:02:00.000Z');
    expect(read.version).toBe(4);
    expect(isLetterImmutable(read)).toBe(true);
  });

  it('rejects a non-monotonic transition', () => {
    const sent = transitionLetter(draft, 'sent');
    expect(() => transitionLetter(sent, 'draft')).toThrow('cannot move');
  });
});
