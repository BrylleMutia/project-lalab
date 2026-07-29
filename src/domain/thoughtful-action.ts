import type { RelationshipItem, ThoughtfulAction } from '@/domain/types';

const DAY = 24 * 60 * 60 * 1000;

function isOpen(item: RelationshipItem) {
  return item.status === 'open' && !item.deletedAt;
}

function parseTime(value?: string) {
  return value ? new Date(value).getTime() : Number.POSITIVE_INFINITY;
}

export function selectThoughtfulAction(
  items: RelationshipItem[],
  now = new Date(),
): ThoughtfulAction {
  const nowTime = now.getTime();

  const promise = items
    .filter((item) => item.kind === 'promise' && isOpen(item) && parseTime(item.dueAt) <= nowTime)
    .sort((a, b) => parseTime(a.dueAt) - parseTime(b.dueAt))[0];

  if (promise) {
    return {
      sourceItemId: promise.id,
      title: promise.title,
      reason: 'A promise is due. A small follow-through matters today.',
      priority: 'promise',
    };
  }

  const event = items
    .filter((item) => {
      const startsAt = parseTime(item.startsAt);
      return item.kind === 'event' && isOpen(item) && startsAt >= nowTime && startsAt <= nowTime + 7 * DAY;
    })
    .sort((a, b) => parseTime(a.startsAt) - parseTime(b.startsAt))[0];

  if (event) {
    return {
      sourceItemId: event.id,
      title: `Send a little encouragement for ${event.title.toLowerCase()}`,
      reason: 'Something important is coming up soon.',
      priority: 'event',
    };
  }

  const idea = items
    .filter((item) => (item.kind === 'date_idea' || item.kind === 'mention') && isOpen(item))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];

  if (idea) {
    return {
      sourceItemId: idea.id,
      title: idea.kind === 'date_idea' ? `Make room for ${idea.title.toLowerCase()}` : `Remember: ${idea.title}`,
      reason: 'A saved detail is ready to become a thoughtful plan.',
      priority: 'idea',
    };
  }

  return {
    title: 'Name one thing you appreciated today',
    reason: 'A quiet observation can become tomorrow’s kind action.',
    priority: 'fallback',
  };
}
