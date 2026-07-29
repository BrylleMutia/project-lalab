import type { CheckInInput, WeeklyCheckIn } from '@/domain/types';

export function submitCheckIn(
  checkIn: WeeklyCheckIn,
  memberIds: string[],
  authorId: string,
  response: CheckInInput,
  now = new Date().toISOString(),
): WeeklyCheckIn {
  if (checkIn.status === 'revealed' || checkIn.status === 'completed') {
    throw new Error('This check-in has already been revealed.');
  }

  const responses = {
    ...checkIn.responses,
    [authorId]: { ...response, authorId, submittedAt: now },
  };
  const everyoneSubmitted = memberIds.every((memberId) => Boolean(responses[memberId]?.submittedAt));

  return {
    ...checkIn,
    responses,
    status: everyoneSubmitted ? 'revealed' : 'waiting_for_partner',
    ...(everyoneSubmitted ? { revealedAt: now } : {}),
    version: checkIn.version + 1,
  };
}

export function withdrawCheckIn(checkIn: WeeklyCheckIn, authorId: string): WeeklyCheckIn {
  if (checkIn.status === 'revealed' || checkIn.status === 'completed') {
    throw new Error('Revealed responses cannot be withdrawn.');
  }

  const responses = { ...checkIn.responses };
  delete responses[authorId];
  return {
    ...checkIn,
    responses,
    status: 'draft',
    version: checkIn.version + 1,
  };
}

export function setCheckInNextStep(checkIn: WeeklyCheckIn, nextStep: string): WeeklyCheckIn {
  if (checkIn.status !== 'revealed' && checkIn.status !== 'completed') {
    throw new Error('Reveal both responses before choosing a next step.');
  }
  return {
    ...checkIn,
    nextStep: nextStep.trim(),
    version: checkIn.version + 1,
  };
}

export function completeCheckIn(checkIn: WeeklyCheckIn, now = new Date().toISOString()) {
  if (!checkIn.nextStep) {
    throw new Error('Choose a shared next step first.');
  }
  return {
    ...checkIn,
    status: 'completed' as const,
    nextStepCompletedAt: now,
    version: checkIn.version + 1,
  };
}
