import type { LalabState } from '@/domain/types';

export type OutboxOperation = {
  id: string;
  tableName: 'relationship_items' | 'daily_reflections' | 'check_ins' | 'letters';
  operation: 'upsert' | 'delete';
  payload: unknown;
  createdAt: string;
  attempts: number;
};

export declare function loadState(): Promise<LalabState | null>;
export declare function saveState(state: LalabState): Promise<void>;
export declare function setSecureValue(key: string, value: string): Promise<void>;
export declare function getSecureValue(key: string): Promise<string | null>;
export declare function removeSecureValue(key: string): Promise<void>;
export declare function enqueueOutbox(operation: OutboxOperation): Promise<void>;
export declare function listOutbox(): Promise<OutboxOperation[]>;
export declare function removeOutbox(id: string): Promise<void>;
export declare function removeOutboxForRecord(
  tableName: OutboxOperation['tableName'],
  recordId: string,
): Promise<void>;
export declare function markOutboxAttempt(id: string): Promise<void>;
