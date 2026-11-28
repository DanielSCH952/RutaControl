import type { SQLiteDatabase } from 'expo-sqlite';

import { GetSettings } from '@/application/use-cases/settings/get-settings';
import { UpdateSettings } from '@/application/use-cases/settings/update-settings';
import { CreateTrip } from '@/application/use-cases/trips/create-trip';
import { DEFAULT_SETTINGS } from '@/domain/entities/settings';
import { initializeDefaultSettings } from '@/infrastructure/database/initialize';
import { migrateDatabase } from '@/infrastructure/database/migrations';
import { SQLiteSettingsRepository } from '@/infrastructure/database/repositories/settings.repository';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';
import { createNodeSQLiteDatabase } from '@/testing/node-sqlite-database';
import { createTestTrip } from '@/testing/sqlite-test.helpers';
import { makeTripInput, TEST_TIMESTAMP, testClock } from '@/testing/trip-test.helpers';

describe('configuración general con SQLite', () => {
  let database: SQLiteDatabase;
  let close: () => void;
  let repository: SQLiteSettingsRepository;
  let tripRepository: SQLiteTripRepository;

  beforeEach(async () => {
    ({ database, close } = createNodeSQLiteDatabase());
    await migrateDatabase(database);
    repository = new SQLiteSettingsRepository(database);
    tripRepository = new SQLiteTripRepository(database);
  });

  afterEach(() => close());

  it('inserta y consulta la configuración inicial sin sobrescribir cambios posteriores', async () => {
    await initializeDefaultSettings(database, TEST_TIMESTAMP);
    await expect(new GetSettings(repository).execute()).resolves.toEqual(DEFAULT_SETTINGS);

    await new UpdateSettings(repository, testClock).execute({
      defaultCapacity: 18,
      defaultContactPhone1: ' 2310000000 ',
      defaultContactPhone2: null,
    });
    await initializeDefaultSettings(database, '2026-11-28T00:00:00.000Z');

    await expect(new GetSettings(repository).execute()).resolves.toEqual({
      defaultCapacity: 18,
      defaultContactPhone1: '2310000000',
      defaultContactPhone2: null,
    });
    await expect(
      database.getFirstAsync<{ updated_at: string }>(
        "SELECT updated_at FROM settings WHERE key = 'default_capacity';",
      ),
    ).resolves.toEqual({ updated_at: TEST_TIMESTAMP });
  });

  it.each([0, -1, 1.5, Number.NaN])('rechaza capacidad predeterminada inválida: %s', async (capacity) => {
    const update = new UpdateSettings(repository, testClock);
    await expect(
      update.execute({
        defaultCapacity: capacity,
        defaultContactPhone1: null,
        defaultContactPhone2: null,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_SETTINGS' });
  });

  it('normaliza teléfonos, permite vacíos y los recupera desde SQLite', async () => {
    const settings = await new UpdateSettings(repository, testClock).execute({
      defaultCapacity: 16,
      defaultContactPhone1: '   ',
      defaultContactPhone2: '  2311464234  ',
    });

    expect(settings).toEqual({
      defaultCapacity: 16,
      defaultContactPhone1: null,
      defaultContactPhone2: '2311464234',
    });
    await expect(new GetSettings(repository).execute()).resolves.toEqual(settings);
    await expect(
      database.getFirstAsync<{ value: string }>(
        "SELECT value FROM settings WHERE key = 'default_contact_phone_1';",
      ),
    ).resolves.toEqual({ value: '' });
  });

  it('aplica la nueva capacidad y teléfonos solo a viajes creados posteriormente', async () => {
    const existingTrip = await createTestTrip(database, { capacity: 15 });
    await new UpdateSettings(repository, testClock).execute({
      defaultCapacity: 20,
      defaultContactPhone1: '2311111111',
      defaultContactPhone2: '2312222222',
    });
    const {
      capacity: _capacity,
      contactPhone1: _phone1,
      contactPhone2: _phone2,
      ...creationInput
    } = makeTripInput({ travelDate: '2026-12-20' });

    const newTrip = await new CreateTrip(tripRepository, testClock, repository).execute(
      creationInput,
    );
    const overriddenTrip = await new CreateTrip(tripRepository, testClock, repository).execute({
      ...creationInput,
      capacity: 8,
      contactPhone1: null,
      contactPhone2: null,
    });

    expect(newTrip).toMatchObject({
      capacity: 20,
      contactPhone1: '2311111111',
      contactPhone2: '2312222222',
    });
    expect(overriddenTrip).toMatchObject({
      capacity: 8,
      contactPhone1: null,
      contactPhone2: null,
    });
    await expect(tripRepository.findById(existingTrip.id)).resolves.toMatchObject({
      capacity: 15,
    });
  });
});
