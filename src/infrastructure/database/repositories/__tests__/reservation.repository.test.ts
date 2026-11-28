import type { SQLiteDatabase } from 'expo-sqlite';

import type { RoutePoint } from '@/domain/entities/route-point';
import { SQLiteReservationRepository } from '@/infrastructure/database/repositories/reservation.repository';
import { makeNewReservation, makeNewRoutePoints } from '@/testing/sqlite-test.helpers';

const points: RoutePoint[] = makeNewRoutePoints(1).map((point, index) => ({
  ...point,
  id: index + 1,
}));

function createTransactionMock(capacity: number, occupiedSeats: number) {
  const getFirstAsync = jest
    .fn()
    .mockResolvedValueOnce({
      id: 1,
      capacity,
      price_per_person: 20000,
      status: 'SCHEDULED',
    })
    .mockResolvedValueOnce({ occupied_seats: occupiedSeats });
  const getAllAsync = jest.fn().mockResolvedValue(
    points.map((point) => ({
      id: point.id,
      trip_id: point.tripId,
      name: point.name,
      reference: point.reference,
      estimated_time: point.estimatedTime,
      position: point.position,
      point_type: point.pointType,
      created_at: point.createdAt,
    })),
  );
  const runAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 9 });
  const transaction = { getFirstAsync, getAllAsync, runAsync } as unknown as SQLiteDatabase;
  const withExclusiveTransactionAsync = jest.fn(
    (callback: (txn: SQLiteDatabase) => Promise<void>) => callback(transaction),
  );
  const database = { withExclusiveTransactionAsync } as unknown as SQLiteDatabase;
  return { database, runAsync, withExclusiveTransactionAsync };
}

describe('SQLiteReservationRepository con dobles transaccionales', () => {
  it('inserta como CONFIRMED dentro de una transacción exclusiva', async () => {
    const { database, runAsync, withExclusiveTransactionAsync } = createTransactionMock(4, 0);
    const repository = new SQLiteReservationRepository(database);
    const created = await repository.create(
      makeNewReservation(1, points, { status: 'CANCELLED' }),
    );

    expect(withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(created).toMatchObject({ id: 9, status: 'CONFIRMED' });
    expect(runAsync).toHaveBeenCalledTimes(1);
    expect(runAsync.mock.calls[0]).toContain('CONFIRMED');
  });

  it('revalida disponibilidad y no ejecuta INSERT cuando no hay asientos', async () => {
    const { database, runAsync, withExclusiveTransactionAsync } = createTransactionMock(1, 1);
    const repository = new SQLiteReservationRepository(database);

    await expect(repository.create(makeNewReservation(1, points))).rejects.toMatchObject({
      code: 'RESERVATION_CAPACITY_EXCEEDED',
      availableSeats: 0,
    });
    expect(withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(runAsync).not.toHaveBeenCalled();
  });
});
