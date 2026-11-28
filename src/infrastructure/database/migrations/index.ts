import type { SQLiteDatabase } from 'expo-sqlite';

import { initialMigration } from './001_initial_schema';

type Migration = {
  version: number;
  up: (database: SQLiteDatabase) => Promise<void>;
};

type UserVersionRow = {
  user_version: number;
};

const migrations: Migration[] = [initialMigration];
const latestVersion = migrations[migrations.length - 1]?.version ?? 0;

async function getUserVersion(database: SQLiteDatabase): Promise<number> {
  const result = await database.getFirstAsync<UserVersionRow>('PRAGMA user_version;');
  return result?.user_version ?? 0;
}

export async function migrateDatabase(database: SQLiteDatabase): Promise<void> {
  const currentVersion = await getUserVersion(database);

  if (currentVersion > latestVersion) {
    throw new Error(
      `La versión de la base de datos (${currentVersion}) es más reciente que la admitida (${latestVersion}).`,
    );
  }

  for (const migration of migrations) {
    if (migration.version <= currentVersion) {
      continue;
    }

    await database.withTransactionAsync(async () => {
      await migration.up(database);
      await database.execAsync(`PRAGMA user_version = ${migration.version};`);
    });
  }

  const migratedVersion = await getUserVersion(database);

  if (migratedVersion !== latestVersion) {
    throw new Error(`No se pudo completar la migración a la versión ${latestVersion}.`);
  }
}
