import type { SQLiteDatabase } from 'expo-sqlite';

import { CreateRoute } from '@/application/use-cases/route-points/create-route';
import { CreateRoutePoint } from '@/application/use-cases/route-points/create-route-point';
import { DeleteRoutePoint } from '@/application/use-cases/route-points/delete-route-point';
import { GetRoutePointsByTrip } from '@/application/use-cases/route-points/get-route-points-by-trip';
import { ReorderRoutePoints } from '@/application/use-cases/route-points/reorder-route-points';
import { UpdateRoutePoint } from '@/application/use-cases/route-points/update-route-point';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { ROUTE_POINT_TYPE } from '@/domain/enums/route-point-type';
import { migrateDatabase } from '@/infrastructure/database/migrations';
import { SQLiteReservationRepository } from '@/infrastructure/database/repositories/reservation.repository';
import { SQLiteRoutePointRepository } from '@/infrastructure/database/repositories/route-point.repository';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';
import { createNodeSQLiteDatabase } from '@/testing/node-sqlite-database';
import {
  createTestTrip,
  makeNewReservation,
  makeNewRoutePoints,
} from '@/testing/sqlite-test.helpers';
import { testClock } from '@/testing/trip-test.helpers';

describe('puntos de ruta con SQLite real', () => {
  let database: SQLiteDatabase;
  let close: () => void;
  let pointRepository: SQLiteRoutePointRepository;
  let tripRepository: SQLiteTripRepository;
  let tripId: number;

  beforeEach(async () => {
    ({ database, close } = createNodeSQLiteDatabase());
    await migrateDatabase(database);
    tripRepository = new SQLiteTripRepository(database);
    pointRepository = new SQLiteRoutePointRepository(database);
    tripId = (await createTestTrip(database)).id;
  });

  afterEach(() => close());

  it('crea, consulta, edita, reordena y elimina puntos conservando posiciones', async () => {
    await new CreateRoute(pointRepository, tripRepository, testClock).execute(tripId, [
      {
        name: 'Origen',
        reference: 'Terminal norte',
        estimatedTime: '06:40',
        pointType: ROUTE_POINT_TYPE.ORIGIN,
      },
      {
        name: 'Centro',
        reference: 'Parque',
        estimatedTime: '07:00',
        pointType: ROUTE_POINT_TYPE.INTERMEDIATE,
      },
      {
        name: 'Destino',
        reference: 'Terminal sur',
        estimatedTime: '08:00',
        pointType: ROUTE_POINT_TYPE.DESTINATION,
      },
    ]);
    const createPoint = new CreateRoutePoint(pointRepository, tripRepository, testClock);
    let points = await createPoint.execute(tripId, {
      name: 'Crucero',
      reference: 'Puente',
      estimatedTime: '07:00',
      pointType: ROUTE_POINT_TYPE.INTERMEDIATE,
    });
    expect(points.map((point) => point.position)).toEqual([1, 2, 3, 4]);

    points = await new UpdateRoutePoint(pointRepository, tripRepository).execute(
      tripId,
      points[1]!.id,
      { ...points[1]!, name: 'Centro actualizado' },
    );
    expect(points[1]!.name).toBe('Centro actualizado');
    points = await new ReorderRoutePoints(pointRepository, tripRepository).execute(tripId, [
      points[0]!.id,
      points[2]!.id,
      points[1]!.id,
      points[3]!.id,
    ]);
    expect(points.map((point) => point.name)).toEqual([
      'Origen',
      'Crucero',
      'Centro actualizado',
      'Destino',
    ]);
    expect(points.map((point) => point.position)).toEqual([1, 2, 3, 4]);

    points = await new DeleteRoutePoint(pointRepository, tripRepository).execute(
      tripId,
      points[1]!.id,
    );
    expect(points.map((point) => point.position)).toEqual([1, 2, 3]);
    await expect(
      new GetRoutePointsByTrip(pointRepository, tripRepository).execute(tripId),
    ).resolves.toEqual(points);
  });

  it('valida pertenencia al viaje y bloquea toda la ruta con reservaciones confirmadas', async () => {
    const points = await pointRepository.saveRoute(tripId, makeNewRoutePoints(tripId));
    const otherTrip = await createTestTrip(database);
    await expect(
      new UpdateRoutePoint(pointRepository, tripRepository).execute(otherTrip.id, points[0]!.id, {
        ...points[0]!,
        name: 'Ajeno',
      }),
    ).rejects.toMatchObject({ code: 'ROUTE_POINT_NOT_FOUND' });

    const reservationRepository = new SQLiteReservationRepository(database);
    await reservationRepository.create(makeNewReservation(tripId, points));
    await expect(
      new UpdateRoutePoint(pointRepository, tripRepository).execute(tripId, points[1]!.id, {
        ...points[1]!,
        name: 'Bloqueado',
      }),
    ).rejects.toMatchObject({ code: 'ROUTE_EDIT_LOCKED' });
    await expect(
      new DeleteRoutePoint(pointRepository, tripRepository).execute(tripId, points[1]!.id),
    ).rejects.toMatchObject({ code: 'ROUTE_EDIT_LOCKED' });
  });

  it('impide eliminar puntos usados por reservaciones canceladas y conserva la ruta', async () => {
    const points = await pointRepository.saveRoute(tripId, makeNewRoutePoints(tripId));
    const reservationRepository = new SQLiteReservationRepository(database);
    const reservation = await reservationRepository.create(
      makeNewReservation(tripId, points, { boardingPointId: points[1]!.id }),
    );
    await reservationRepository.save({
      ...reservation,
      status: RESERVATION_STATUS.CANCELLED,
    });

    await expect(
      new DeleteRoutePoint(pointRepository, tripRepository).execute(tripId, points[1]!.id),
    ).rejects.toMatchObject({ code: 'ROUTE_POINT_IN_USE' });
    await expect(pointRepository.findByTripId(tripId)).resolves.toEqual(points);
  });

  it('impide reordenar puntos si invierte el recorrido oficial de una reservación', async () => {
    const [origin, intermediate, destination] = makeNewRoutePoints(tripId);
    const points = await pointRepository.saveRoute(tripId, [
      origin!,
      intermediate!,
      {
        ...intermediate!,
        name: 'Segundo intermedio',
        position: 3,
      },
      { ...destination!, position: 4 },
    ]);
    const reservationRepository = new SQLiteReservationRepository(database);
    const reservation = await reservationRepository.create(
      makeNewReservation(tripId, points, {
        boardingPointId: points[1]!.id,
        dropoffPointId: points[2]!.id,
      }),
    );
    await reservationRepository.save({
      ...reservation,
      status: RESERVATION_STATUS.CANCELLED,
    });

    await expect(
      new ReorderRoutePoints(pointRepository, tripRepository).execute(tripId, [
        points[0]!.id,
        points[2]!.id,
        points[1]!.id,
        points[3]!.id,
      ]),
    ).rejects.toMatchObject({ code: 'ROUTE_CHANGE_BREAKS_RESERVATION' });
    await expect(pointRepository.findByTripId(tripId)).resolves.toEqual(points);
  });


  it('mantiene claves foráneas activas en la conexión de la aplicación', async () => {
    await expect(
      database.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys;'),
    ).resolves.toEqual({ foreign_keys: 1 });
    const orphan = { ...makeNewRoutePoints(999)[0]! };
    await expect(
      pointRepository.saveRoute(999, makeNewRoutePoints(999)),
    ).rejects.toMatchObject({
      code: 'TRIP_NOT_FOUND',
    });
    await expect(
      database.runAsync(
        `INSERT INTO route_points (
          trip_id, name, reference, estimated_time, position, point_type, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        orphan.tripId,
        orphan.name,
        orphan.reference,
        orphan.estimatedTime,
        orphan.position,
        orphan.pointType,
        orphan.createdAt,
      ),
    ).rejects.toThrow();
  });
});

