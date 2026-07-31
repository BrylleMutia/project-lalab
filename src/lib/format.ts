import type { RelationshipItemKind } from '@/domain/types';

export function formatMoment(value?: string) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function itemKindLabel(kind: RelationshipItemKind) {
  return {
    mention: 'Mention',
    event: 'Plan / Event',
    bucket_item: 'Bucket wish',
    todo: 'Shared todo',
    date_idea: 'Date idea',
    promise: 'Promise',
    action: 'Action',
    profile_fact: 'Profile fact',
  }[kind];
}
