import type { Letter, LetterStatus } from '@/domain/types';

const transitions: Record<LetterStatus, readonly LetterStatus[]> = {
  draft: ['scheduled', 'sent', 'cancelled'],
  scheduled: ['draft', 'scheduled', 'sent', 'cancelled'],
  sent: ['delivered'],
  delivered: ['read'],
  read: [],
  cancelled: [],
};

export function canTransitionLetter(from: LetterStatus, to: LetterStatus) {
  return transitions[from].includes(to);
}

export function transitionLetter(
  letter: Letter,
  status: LetterStatus,
  at = new Date().toISOString(),
): Letter {
  if (letter.status === status && status === 'scheduled') return letter;
  if (!canTransitionLetter(letter.status, status)) {
    throw new Error(`Letter cannot move from ${letter.status} to ${status}.`);
  }
  return {
    ...letter,
    status,
    updatedAt: at,
    version: letter.version + 1,
    syncState: 'pending',
    ...(status === 'sent' ? { sentAt: at } : {}),
    ...(status === 'delivered' ? { deliveredAt: at } : {}),
    ...(status === 'read' ? { readAt: at } : {}),
    ...(status === 'cancelled' ? { cancelledAt: at } : {}),
  };
}

export function isLetterImmutable(letter: Letter) {
  return ['sent', 'delivered', 'read'].includes(letter.status);
}
