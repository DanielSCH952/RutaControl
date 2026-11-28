import type { SQLiteDatabase } from 'expo-sqlite';

import { GetTripHistory } from '@/application/use-cases/history/get-trip-history';
import { GetTripHistorySummary } from '@/application/use-cases/history/get-trip-history-summary';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { migrateDatabase } from '@/infrastructure/database/migrations';
import { SQLiteReservationRepository } from '@/infrastructure/database/repositories/reservation.repository';
import { SQLiteRoutePointRepository } from '@/infrastructure/database/repositories/route-point.repository';
import { SQLiteTripHistoryRepository } from '@/infrastructure/database/repositories/trip-history.repository';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';
import { createNodeSQLiteDatabase } from '@/testing/node-sqlite-database';
import {
  createTestTrip,
  makeNewReservation,
  makeNewRoutePoints,
} from '@/testing/sqlite-test.helpers';

describe('historial de viajes con SQLite', () => {
  let database: SQLiteDatabase;
  let close: () => void;
  let historyRepository: SQLiteTripHistoryRepository;
  let reservationRepository: SQLiteReservationRepository;
  let routePointRepository: SQLiteRoutePointRepository;
  let tripRepository: SQLiteTripRepository;

  beforeEach(async () => {
    ({ database, close } = createNodeSQLiteDatabase());
    await migrateDatabase(database);
    historyRepository = new SQLiteTripHistoryRepository(database);
    reservationRepository = new SQLiteReservationRepository(database);
    routePointRepository = new SQLiteRoutePointRepository(database);
    tripRepository = new SQLiteTripRepository(database);
  });

  afterEach(() => close());

  async function addTrip(overrides: Partial<Trip> = {}): Promise<{
    trip: Trip;
    points: RoutePoint[];
  }> {
    const trip = await createTestTrip(database, overrides);
    const points = await routePointRepository.saveRoute(
      trip.id,
      makeNewRoutePoints(trip.id),
    );
    return { trip, points };
  }

  it('incluye completados y cancelados, excluye programados y ordena por fecha descendente', async () => {
    const old = await addTrip({
      travelDate: '2026-11-19',
      status: TRIP_STATUS.COMPLETED,
    });
    const completed = await addTrip({
      travelDate: '2026-11-20',
      status: TRIP_STATUS.COMPLETED,
      origin: 'Origen histórico',
      destination: 'Destino histórico',
      pricePerPerson: 17550,
      capacity: 12,
    });
    const cancelled = await addTrip({
      travelDate: '2026-11-21',
      status: TRIP_STATUS.CANCELLED,
    });
    const scheduled = await addTrip({ travelDate: '2026-11-22' });

    await reservationRepository.create(
      makeNewReservation(completed.trip.id, completed.points, {
        passengerName: 'Nombre privado',
        passengerPhone: '5550000000',
        boardingPointId: null,
        boardingCustom: 'Domicilio privado',
        dropoffPointId: null,
        dropoffCustom: 'Descenso privado',
        notes: 'Observación privada',
        seatCount: 2,
      }),
    );
    const cancelledReservation = await reservationRepository.create(
      makeNewReservation(completed.trip.id, completed.points, { seatCount: 4 }),
    );
    await reservationRepository.save({
      ...cancelledReservation,
      status: RESERVATION_STATUS.CANCELLED,
    });
    await reservationRepository.create(
      makeNewReservation(scheduled.trip.id, scheduled.points, {
        passengerName: 'Programado privado',
      }),
    );

    const history = await new GetTripHistory(historyRepository).execute();

    expect(history.map((summary) => summary.tripId)).toEqual([
      cancelled.trip.id,
      completed.trip.id,
      old.trip.id,
    ]);
    const summary = history[1]!;
    expect(summary).toEqual({
      tripId: completed.trip.id,
      status: TRIP_STATUS.COMPLETED,
      travelDate: '2026-11-20',
      origin: 'Origen histórico',
      destination: 'Destino histórico',
      pricePerPerson: 17550,
      capacity: 12,
      confirmedReservationCount: 1,
      confirmedSeatCount: 2,
      snapshotAt: null,
    });
    expect(Object.keys(summary).sort()).toEqual(
      [
        'tripId',
        'status',
        'travelDate',
        'origin',
        'destination',
        'pricePerPerson',
        'capacity',
        'confirmedReservationCount',
        'confirmedSeatCount',
        'snapshotAt',
      ].sort(),
    );
    expect(JSON.stringify(history)).not.toMatch(
      /Nombre privado|5550000000|Domicilio privado|Descenso privado|Observación privada|Programado privado/,
    );
    await expect(
      new GetTripHistorySummary(historyRepository).execute(completed.trip.id),
    ).resolves.toEqual(summary);
    await expect(
      new GetTripHistorySummary(historyRepository).execute(scheduled.trip.id),
    ).rejects.toMatchObject({ code: 'TRIP_NOT_FOUND' });
  });

  it('congela los totales al finalizar aunque las reservaciones cambien después', async () => {
    const { trip, points } = await addTrip();
    const reservation = await reservationRepository.create(
      makeNewReservation(trip.id, points, { seatCount: 2 }),
    );
    const completed = await tripRepository.save({
      ...trip,
      status: TRIP_STATUS.COMPLETED,
      updatedAt: '2026-11-27T15:00:00.000Z',
    });

    expect(completed).toMatchObject({
      historyReservationCount: 1,
      historySeatCount: 2,
      historySnapshotAt: '2026-11-27T15:00:00.000Z',
    });
    await reservationRepository.save({ ...reservation, seatCount: 4 });
    await expect(
      new GetTripHistorySummary(historyRepository).execute(trip.id),
    ).resolves.toMatchObject({ confirmedReservationCount: 1, confirmedSeatCount: 2 });
  });
});
