import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from './connection';
import { migrateDatabase } from './migrations';

const DEFAULT_SETTINGS = [
  { key: 'default_capacity', value: '15' },
  { key: 'default_contact_phone_1', value: '2311464675' },
  { key: 'default_contact_phone_2', value: '2311464234' },
] as const;

let initializationPromise: Promise<void> | null = null;

async function initializeDefaultSettings(database: SQLiteDatabase): Promise<void> {
  const updatedAt = new Date().toISOString();

  await database.withTransactionAsync(async () => {
    for (const setting of DEFAULT_SETTINGS) {
      await database.runAsync(
        'INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?);',
        setting.key,
        setting.value,
        updatedAt,
      );
    }
  });
}

async function prepareDatabase(): Promise<void> {
  const database = await getDatabase();
  await migrateDatabase(database);
  await initializeDefaultSettings(database);
}

export function initializeDatabase(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = prepareDatabase().catch((error: unknown) => {
      initializationPromise = null;
      throw error;
    });
  }

  return initializationPromise;
}
