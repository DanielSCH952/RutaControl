import type { SQLiteDatabase } from 'expo-sqlite';

import { RunDataMaintenance } from '@/application/use-cases/maintenance/run-data-maintenance';
import { DEFAULT_SETTINGS } from '@/domain/entities/settings';
import { createSettingsRows } from '@/infrastructure/database/mappers/settings.mapper';
import { SQLiteDataRetentionService } from '@/infrastructure/database/maintenance/data-retention';
import { getDatabase } from './connection';
import { migrateDatabase } from './migrations';

let initializationPromise: Promise<void> | null = null;

export async function initializeDefaultSettings(
  database: SQLiteDatabase,
  updatedAt = new Date().toISOString(),
): Promise<void> {
  const settings = createSettingsRows(DEFAULT_SETTINGS, updatedAt);
  await database.withTransactionAsync(async () => {
    for (const setting of settings) {
      await database.runAsync(
        'INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?);',
        setting.key,
        setting.value,
        setting.updatedAt,
      );
    }
  });
}

async function prepareDatabase(): Promise<void> {
  const database = await getDatabase();
  await migrateDatabase(database);
  await initializeDefaultSettings(database);
  await new RunDataMaintenance(new SQLiteDataRetentionService(database)).execute();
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
