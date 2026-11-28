import type { SQLiteDatabase } from 'expo-sqlite';

import type { SettingsRepository } from '@/application/repositories/settings.repository';
import type { AppSettings } from '@/domain/entities/settings';
import {
  createSettingsRows,
  mapSettingsRows,
  type SettingRow,
} from '@/infrastructure/database/mappers/settings.mapper';

export class SQLiteSettingsRepository implements SettingsRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async get(): Promise<AppSettings> {
    const rows = await this.database.getAllAsync<SettingRow>(
      `SELECT key, value FROM settings
       WHERE key IN ('default_capacity', 'default_contact_phone_1', 'default_contact_phone_2');`,
    );
    return mapSettingsRows(rows);
  }

  async save(settings: AppSettings, updatedAt: string): Promise<void> {
    const rows = createSettingsRows(settings, updatedAt);
    await this.database.withTransactionAsync(async () => {
      for (const row of rows) {
        await this.database.runAsync(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET
             value = excluded.value,
             updated_at = excluded.updated_at;`,
          row.key,
          row.value,
          row.updatedAt,
        );
      }
    });
  }
}
