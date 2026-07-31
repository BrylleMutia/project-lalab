import type { LalabState } from '@/domain/types';
import type { OutboxOperation } from '@/lib/local-database.native';

const STATE_KEY = 'lalab.state.v1';
const OUTBOX_KEY = 'lalab.outbox.v1';

function canUseStorage() {
  return typeof globalThis.localStorage !== 'undefined';
}

export async function loadState(): Promise<LalabState | null> {
  if (!canUseStorage()) return null;
  const value = globalThis.localStorage.getItem(STATE_KEY);
  return value ? (JSON.parse(value) as LalabState) : null;
}

export async function saveState(state: LalabState) {
  if (canUseStorage()) globalThis.localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export async function getSecureValue(key: string) {
  return canUseStorage() ? globalThis.localStorage.getItem(`lalab.secure.${key}`) : null;
}

export async function setSecureValue(key: string, value: string) {
  if (canUseStorage()) globalThis.localStorage.setItem(`lalab.secure.${key}`, value);
}

export async function removeSecureValue(key: string) {
  if (canUseStorage()) globalThis.localStorage.removeItem(`lalab.secure.${key}`);
}

export async function listOutbox(): Promise<OutboxOperation[]> {
  if (!canUseStorage()) return [];
  const value = globalThis.localStorage.getItem(OUTBOX_KEY);
  return value ? (JSON.parse(value) as OutboxOperation[]) : [];
}

export async function enqueueOutbox(operation: OutboxOperation) {
  const current = await listOutbox();
  const next = [...current.filter((item) => item.id !== operation.id), operation];
  if (canUseStorage()) globalThis.localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
}

export async function removeOutbox(id: string) {
  const current = await listOutbox();
  if (canUseStorage()) {
    globalThis.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify(current.filter((operation) => operation.id !== id)),
    );
  }
}

export async function removeOutboxForRecord(
  tableName: OutboxOperation['tableName'],
  recordId: string,
) {
  const current = await listOutbox();
  if (canUseStorage()) {
    globalThis.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify(
        current.filter((operation) => {
          if (operation.tableName !== tableName) return true;
          const payload = operation.payload as { id?: unknown };
          return payload.id !== recordId;
        }),
      ),
    );
  }
}

export async function markOutboxAttempt(id: string) {
  const current = await listOutbox();
  if (canUseStorage()) {
    globalThis.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify(
        current.map((operation) =>
          operation.id === id ? { ...operation, attempts: operation.attempts + 1 } : operation,
        ),
      ),
    );
  }
}

export type { OutboxOperation };
