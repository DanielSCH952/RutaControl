import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const DATABASE_NAME = 'rutacontrol.db';

let connectionPromise: Promise<SQLiteDatabase> | null = null;

async function openConnection(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync(DATABASE_NAME);

  try {
    await database.execAsync('PRAGMA foreign_keys = ON;');

    const result = await database.getFirstAsync<{ foreign_keys: number }>(
      'PRAGMA foreign_keys;',
    );

    if (result?.foreign_keys !== 1) {
      throw new Error('No se pudieron activar las claves foráneas de SQLite.');
    }

    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}

export function getDatabase(): Promise<SQLiteDatabase> {
  if (!connectionPromise) {
    connectionPromise = openConnection().catch((error: unknown) => {
      connectionPromise = null;
      throw error;
    });
  }

  return connectionPromise;
}
