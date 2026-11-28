import type { SQLiteDatabase } from 'expo-sqlite';

import { GetTripHistorySummary } from '@/application/use-cases/history/get-trip-history-summary';
import { RunDataMaintenance } from '@/application/use-cases/maintenance/run-data-maintenance';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { SQLiteDataRetentionService } from '@/infrastructure/database/maintenance/data-retention';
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

const maintenanceClock = () => new Date(2026, 10, 27, 12, 30);

describe('mantenimiento y retención con SQLite', () => {
  let database: SQLiteDatabase;
  let close: () => void;
  let maintenance: RunDataMaintenance;
  let reservationRepository: SQLiteReservationRepository;
  let routePointRepository: SQLiteRoutePointRepository;
  let tripRepository: SQLiteTripRepository;

  beforeEach(async () => {
    ({ database, close } = createNodeSQLiteDatabase());
    await migrateDatabase(database);
    maintenance = new RunDataMaintenance(
      new SQLiteDataRetentionService(database),
      maintenanceClock,
    );
    reservationRepository = new SQLiteReservationRepository(database);
    routePointRepository = new SQLiteRoutePointRepository(database);
    tripRepository = new SQLiteTripRepository(database);
  });

  afterEach(() => close());

  async function addTrip(travelDate: string): Promise<{ trip: Trip; points: RoutePoint[] }> {
    const trip = await createTestTrip(database, {
      travelDate,
      status: TRIP_STATUS.COMPLETED,
      capacity: 20,
    });
    const points = await routePointRepository.saveRoute(
      trip.id,
      makeNewRoutePoints(trip.id),
    );
    return { trip, points };
  }

  it('depura solo lo vencido, conserva viajes y totales, y es idempotente', async () => {
    const expired = await addTrip('2026-11-12');
    const boundary = await addTrip('2026-11-13');
    const recent = await addTrip('2026-11-20');
    const withoutReservations = await addTrip('2026-11-01');

    await reservationRepository.create(
      makeNewReservation(expired.trip.id, expired.points, {
        passengerName: 'Pasajero privado',
        passengerPhone: '5551112222',
        boardingPointId: null,
        boardingCustom: 'Ascenso privado',
        dropoffPointId: null,
        dropoffCustom: 'Descenso privado',
        notes: 'Nota privada',
        seatCount: 2,
      }),
    );
    await reservationRepository.create(
      makeNewReservation(expired.trip.id, expired.points, { seatCount: 1 }),
    );
    const cancelled = await reservationRepository.create(
      makeNewReservation(expired.trip.id, expired.points, { seatCount: 4 }),
    );
    await reservationRepository.save({
      ...cancelled,
      status: RESERVATION_STATUS.CANCELLED,
    });
    await reservationRepository.create(
      makeNewReservation(boundary.trip.id, boundary.points),
    );
    await reservationRepository.create(makeNewReservation(recent.trip.id, recent.points));

    await expect(maintenance.execute()).resolves.toEqual({
      processedTripCount: 1,
      deletedReservationCount: 3,
    });
    await expect(reservationRepository.findByTripId(expired.trip.id)).resolves.toHaveLength(0);
    await expect(reservationRepository.findByTripId(boundary.trip.id)).resolves.toHaveLength(1);
    await expect(reservationRepository.findByTripId(recent.trip.id)).resolves.toHaveLength(1);
    await expect(tripRepository.findAll()).resolves.toHaveLength(4);
    await expect(tripRepository.findById(withoutReservations.trip.id)).resolves.toMatchObject({
      historySnapshotAt: null,
    });

    const history = await new GetTripHistorySummary(
      new SQLiteTripHistoryRepository(database),
    ).execute(expired.trip.id);
    expect(history).toMatchObject({
      confirmedReservationCount: 2,
      confirmedSeatCount: 3,
      snapshotAt: maintenanceClock().toISOString(),
    });
    expect(JSON.stringify(history)).not.toMatch(
      /Pasajero privado|5551112222|Ascenso privado|Descenso privado|Nota privada/,
    );

    await expect(maintenance.execute()).resolves.toEqual({
      processedTripCount: 0,
      deletedReservationCount: 0,
    });
    await expect(tripRepository.findById(expired.trip.id)).resolves.toMatchObject({
      historyReservationCount: 2,
      historySeatCount: 3,
      historySnapshotAt: maintenanceClock().toISOString(),
    });
  });

  it('elimina reservaciones canceladas y conserva totales confirmados en cero', async () => {
    const { trip, points } = await addTrip('2026-10-01');
    const reservation = await reservationRepository.create(
      makeNewReservation(trip.id, points, { seatCount: 5 }),
    );
    await reservationRepository.save({
      ...reservation,
      status: RESERVATION_STATUS.CANCELLED,
    });

    await expect(maintenance.execute()).resolves.toEqual({
      processedTripCount: 1,
      deletedReservationCount: 1,
    });
    await expect(tripRepository.findById(trip.id)).resolves.toMatchObject({
      historyReservationCount: 0,
      historySeatCount: 0,
      historySnapshotAt: maintenanceClock().toISOString(),
    });
  });

  it('revierte snapshots y eliminaciones de todos los viajes si una operación falla', async () => {
    const first = await addTrip('2026-10-01');
    const second = await addTrip('2026-10-02');
    await reservationRepository.create(makeNewReservation(first.trip.id, first.points));
    await reservationRepository.create(makeNewReservation(second.trip.id, second.points));
    await database.execAsync(
      `CREATE TRIGGER fail_maintenance_delete
       BEFORE DELETE ON reservations
       WHEN OLD.trip_id = ${second.trip.id}
       BEGIN
         SELECT RAISE(ABORT, 'forced_maintenance_failure');
       END;`,
    );

    await expect(maintenance.execute()).rejects.toThrow('forced_maintenance_failure');
    await expect(reservationRepository.findByTripId(first.trip.id)).resolves.toHaveLength(1);
    await expect(reservationRepository.findByTripId(second.trip.id)).resolves.toHaveLength(1);
    await expect(tripRepository.findById(first.trip.id)).resolves.toMatchObject({
      historySnapshotAt: null,
    });
    await expect(tripRepository.findById(second.trip.id)).resolves.toMatchObject({
      historySnapshotAt: null,
    });

    await database.execAsync('DROP TRIGGER fail_maintenance_delete;');
    await expect(maintenance.execute()).resolves.toEqual({
      processedTripCount: 2,
      deletedReservationCount: 2,
    });
  });
});

