import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';

import type { LalabState } from '@/domain/types';

const DATABASE_NAME = 'lalab.db';
const DATABASE_KEY_NAME = 'lalab.database-key.v1';
const STATE_KEY = 'lalab.state.v1';

export type OutboxOperation = {
  id: string;
  tableName: string;
  operation: 'upsert' | 'delete';
  payload: unknown;
  createdAt: string;
  attempts: number;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function getDatabaseKey() {
  const existing = await SecureStore.getItemAsync(DATABASE_KEY_NAME);
  if (existing) return existing;
  const generated = bytesToHex(await Crypto.getRandomBytesAsync(32));
  await SecureStore.setItemAsync(DATABASE_KEY_NAME, generated, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return generated;
}

async function openDatabase() {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);
  const key = await getDatabaseKey();
  await database.execAsync(`
    PRAGMA key = '${key}';
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY NOT NULL,
      table_name TEXT NOT NULL,
      operation TEXT NOT NULL CHECK (operation IN ('upsert', 'delete')),
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    );
  `);
  return database;
}

async function getDatabase() {
  databasePromise ??= openDatabase();
  return databasePromise;
}

export async function loadState(): Promise<LalabState | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_state WHERE key = ?',
    STATE_KEY,
  );
  return row ? (JSON.parse(row.value) as LalabState) : null;
}

export async function saveState(state: LalabState) {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT INTO app_state (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    STATE_KEY,
    JSON.stringify(state),
    new Date().toISOString(),
  );
}

export async function getSecureValue(key: string) {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_state WHERE key = ?',
    `secure:${key}`,
  );
  return row?.value ?? null;
}

export async function setSecureValue(key: string, value: string) {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT INTO app_state (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    `secure:${key}`,
    value,
    new Date().toISOString(),
  );
}

export async function removeSecureValue(key: string) {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM app_state WHERE key = ?', `secure:${key}`);
}

export async function enqueueOutbox(operation: OutboxOperation) {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT OR REPLACE INTO outbox (id, table_name, operation, payload, created_at, attempts)
     VALUES (?, ?, ?, ?, ?, ?)`,
    operation.id,
    operation.tableName,
    operation.operation,
    JSON.stringify(operation.payload),
    operation.createdAt,
    operation.attempts,
  );
}

export async function listOutbox(): Promise<OutboxOperation[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{
    id: string;
    table_name: string;
    operation: OutboxOperation['operation'];
    payload: string;
    created_at: string;
    attempts: number;
  }>('SELECT * FROM outbox ORDER BY created_at ASC');
  return rows.map((row) => ({
    id: row.id,
    tableName: row.table_name,
    operation: row.operation,
    payload: JSON.parse(row.payload) as unknown,
    createdAt: row.created_at,
    attempts: row.attempts,
  }));
}

export async function removeOutbox(id: string) {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM outbox WHERE id = ?', id);
}

export async function removeOutboxForRecord(
  tableName: OutboxOperation['tableName'],
  recordId: string,
) {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ id: string; payload: string }>(
    'SELECT id, payload FROM outbox WHERE table_name = ?',
    tableName,
  );
  const matchingIds = rows
    .filter((row) => {
      try {
        const payload = JSON.parse(row.payload) as { id?: unknown };
        return payload.id === recordId;
      } catch {
        return false;
      }
    })
    .map((row) => row.id);
  for (const id of matchingIds) {
    await database.runAsync('DELETE FROM outbox WHERE id = ?', id);
  }
}

export async function markOutboxAttempt(id: string) {
  const database = await getDatabase();
  await database.runAsync('UPDATE outbox SET attempts = attempts + 1 WHERE id = ?', id);
}
