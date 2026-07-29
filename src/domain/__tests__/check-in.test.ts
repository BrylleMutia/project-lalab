import { completeCheckIn, setCheckInNextStep, submitCheckIn, withdrawCheckIn } from '@/domain/check-in';
import type { WeeklyCheckIn } from '@/domain/types';

const draft: WeeklyCheckIn = {
  id: 'check',
  workspaceId: 'space',
  weekOf: '2026-07-27',
  status: 'draft',
  responses: {},
  version: 1,
};
const response = { feltGood: 'Time together', needsAttention: 'Planning', nextWeek: 'Dinner' };

describe('weekly check-in state machine', () => {
  it('keeps the first response sealed and reveals only on the second submission', () => {
    const waiting = submitCheckIn(draft, ['a', 'b'], 'a', response, '2026-07-30T00:00:00Z');
    expect(waiting.status).toBe('waiting_for_partner');
    expect(waiting.revealedAt).toBeUndefined();

    const revealed = submitCheckIn(waiting, ['a', 'b'], 'b', response, '2026-07-30T00:01:00Z');
    expect(revealed.status).toBe('revealed');
    expect(revealed.revealedAt).toBe('2026-07-30T00:01:00Z');
  });

  it('allows withdrawal before reveal and forbids it afterward', () => {
    const waiting = submitCheckIn(draft, ['a', 'b'], 'a', response);
    expect(withdrawCheckIn(waiting, 'a').status).toBe('draft');
    const revealed = submitCheckIn(waiting, ['a', 'b'], 'b', response);
    expect(() => withdrawCheckIn(revealed, 'a')).toThrow('cannot be withdrawn');
  });

  it('requires a shared next step before completion', () => {
    const revealed = submitCheckIn(submitCheckIn(draft, ['a', 'b'], 'a', response), ['a', 'b'], 'b', response);
    expect(() => completeCheckIn(revealed)).toThrow('Choose a shared next step');
    const withStep = setCheckInNextStep(revealed, 'Plan dinner on Thursday');
    expect(completeCheckIn(withStep).status).toBe('completed');
  });
});
