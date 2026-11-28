import type { SQLiteDatabase } from 'expo-sqlite';

import type { Trip } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import type { TripRow } from '@/infrastructure/database/mappers/trip.mapper';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';
import { makeTrip } from '@/testing/trip-test.helpers';

function toRow(trip: Trip): TripRow {
  return {
    id: trip.id,
    origin: trip.origin,
    destination: trip.destination,
    travel_date: trip.travelDate,
    departure_time: trip.departureTime,
    price_per_person: trip.pricePerPerson,
    capacity: trip.capacity,
    contact_phone_1: trip.contactPhone1,
    contact_phone_2: trip.contactPhone2,
    notes: trip.notes,
    status: trip.status,
    history_reservation_count: trip.historyReservationCount,
    history_seat_count: trip.historySeatCount,
    history_snapshot_at: trip.historySnapshotAt,
    created_at: trip.createdAt,
    updated_at: trip.updatedAt,
  };
}

function createTransactionMock(currentTrip: Trip, occupiedSeats: number) {
  const getFirstAsync = jest
    .fn()
    .mockResolvedValueOnce(toRow(currentTrip))
    .mockResolvedValueOnce({ confirmed_reservations: 0, occupied_seats: occupiedSeats });
  const runAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 0 });
  const transaction = { getFirstAsync, runAsync } as unknown as SQLiteDatabase;
  const withExclusiveTransactionAsync = jest.fn(
    (callback: (txn: SQLiteDatabase) => Promise<void>) => callback(transaction),
  );
  const database = { withExclusiveTransactionAsync } as unknown as SQLiteDatabase;

  return { database, getFirstAsync, runAsync, withExclusiveTransactionAsync };
}

describe('SQLiteTripRepository', () => {
  it('inserta todos los valores operativos e históricos y devuelve el id generado', async () => {
    const runAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 7 });
    const database = { runAsync } as unknown as SQLiteDatabase;
    const repository = new SQLiteTripRepository(database);
    const { id: _id, ...newTrip } = makeTrip();

    const createdTrip = await repository.create(newTrip);

    expect(createdTrip.id).toBe(7);
    const [sql, ...parameters] = runAsync.mock.calls[0] ?? [];
    expect(sql).toContain('INSERT INTO trips');
    expect(sql.match(/\?/g)).toHaveLength(15);
    expect(parameters).toHaveLength(15);
    expect(parameters).toContain('SCHEDULED');
  });

  it('revalida y guarda una edición permitida dentro de una transacción exclusiva', async () => {
    const currentTrip = makeTrip();
    const { database, runAsync, withExclusiveTransactionAsync } = createTransactionMock(
      currentTrip,
      4,
    );
    const repository = new SQLiteTripRepository(database);

    const savedTrip = await repository.save({
      ...currentTrip,
      contactPhone1: '2310000000',
      capacity: 18,
    });

    expect(withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(runAsync).toHaveBeenCalledTimes(1);
    expect(savedTrip.contactPhone1).toBe('2310000000');
    expect(savedTrip.capacity).toBe(18);
  });

  it('no ejecuta el UPDATE si una reservación confirmada bloquea el cambio', async () => {
    const currentTrip = makeTrip();
    const { database, runAsync } = createTransactionMock(currentTrip, 2);
    const repository = new SQLiteTripRepository(database);

    await expect(
      repository.save({ ...currentTrip, pricePerPerson: 15000 }),
    ).rejects.toMatchObject({ code: 'TRIP_EDIT_LOCKED' });
    expect(runAsync).not.toHaveBeenCalled();
  });

  it('no ejecuta el UPDATE de cancelación con asientos confirmados', async () => {
    const currentTrip = makeTrip();
    const { database, runAsync } = createTransactionMock(currentTrip, 1);
    const repository = new SQLiteTripRepository(database);

    await expect(
      repository.save({ ...currentTrip, status: TRIP_STATUS.CANCELLED }),
    ).rejects.toMatchObject({ code: 'TRIP_CANCELLATION_BLOCKED' });
    expect(runAsync).not.toHaveBeenCalled();
  });
});
