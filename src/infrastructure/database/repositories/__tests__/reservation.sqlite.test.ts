import type { SQLiteDatabase } from 'expo-sqlite';

import { CancelReservation } from '@/application/use-cases/reservations/cancel-reservation';
import { CreateReservation } from '@/application/use-cases/reservations/create-reservation';
import { DeleteReservation } from '@/application/use-cases/reservations/delete-reservation';
import { GetReservationById } from '@/application/use-cases/reservations/get-reservation-by-id';
import { GetReservationsByTrip } from '@/application/use-cases/reservations/get-reservations-by-trip';
import { UpdateReservation } from '@/application/use-cases/reservations/update-reservation';
import { UpdateTripCapacity } from '@/application/use-cases/trips/update-trip-capacity';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { migrateDatabase } from '@/infrastructure/database/migrations';
import { SQLiteReservationRepository } from '@/infrastructure/database/repositories/reservation.repository';
import { SQLiteRoutePointRepository } from '@/infrastructure/database/repositories/route-point.repository';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';
import { createNodeSQLiteDatabase } from '@/testing/node-sqlite-database';
import {
  createTestTrip,
  makeNewReservation,
  makeNewRoutePoints,
  makeReservationInput,
} from '@/testing/sqlite-test.helpers';
import { testClock } from '@/testing/trip-test.helpers';

describe('reservaciones con SQLite real', () => {
  let database: SQLiteDatabase;
  let close: () => void;
  let reservationRepository: SQLiteReservationRepository;
  let pointRepository: SQLiteRoutePointRepository;
  let tripRepository: SQLiteTripRepository;
  let trip: Trip;
  let points: RoutePoint[];

  beforeEach(async () => {
    ({ database, close } = createNodeSQLiteDatabase());
    await migrateDatabase(database);
    tripRepository = new SQLiteTripRepository(database);
    pointRepository = new SQLiteRoutePointRepository(database);
    reservationRepository = new SQLiteReservationRepository(database);
    trip = await createTestTrip(database, { capacity: 4 });
    points = await pointRepository.saveRoute(trip.id, makeNewRoutePoints(trip.id));
  });

  afterEach(() => close());

  function createUseCase(): CreateReservation {
    return new CreateReservation(
      reservationRepository,
      tripRepository,
      pointRepository,
      testClock,
    );
  }

  it('crea confirmada con precio predeterminado y consulta por id y viaje', async () => {
    const reservation = await createUseCase().execute(
      trip.id,
      makeReservationInput(points, { seatCount: 2 }),
    );
    expect(reservation).toMatchObject({
      tripId: trip.id,
      passengerName: 'Ana Pérez',
      passengerPhone: null,
      seatCount: 2,
      pricePerPerson: 20000,
      status: RESERVATION_STATUS.CONFIRMED,
    });
    await expect(new GetReservationById(reservationRepository).execute(reservation.id)).resolves.toEqual(
      reservation,
    );
    await expect(
      new GetReservationsByTrip(reservationRepository, tripRepository).execute(trip.id),
    ).resolves.toEqual([reservation]);
    await expect(tripRepository.getConfirmedSeatCount(trip.id)).resolves.toBe(2);
  });

  it('rechaza capacidad agotada sin insertar registros parciales', async () => {
    await createUseCase().execute(trip.id, makeReservationInput(points, { seatCount: 3 }));
    await expect(
      createUseCase().execute(trip.id, makeReservationInput(points, { seatCount: 2 })),
    ).rejects.toMatchObject({
      code: 'RESERVATION_CAPACITY_EXCEEDED',
      requestedSeats: 2,
      availableSeats: 1,
    });
    await expect(reservationRepository.findByTripId(trip.id)).resolves.toHaveLength(1);
    await expect(tripRepository.getConfirmedSeatCount(trip.id)).resolves.toBe(3);
  });

  it('modifica asientos con validación de la diferencia y conserva el estado ante errores', async () => {
    const reservation = await createUseCase().execute(
      trip.id,
      makeReservationInput(points, { seatCount: 2 }),
    );
    const update = new UpdateReservation(
      reservationRepository,
      tripRepository,
      pointRepository,
      testClock,
    );
    const updated = await update.execute(
      reservation.id,
      makeReservationInput(points, { seatCount: 4, passengerName: 'Ana actualizada' }),
    );
    expect(updated).toMatchObject({ seatCount: 4, passengerName: 'Ana actualizada' });
    await expect(
      update.execute(reservation.id, makeReservationInput(points, { seatCount: 5 })),
    ).rejects.toMatchObject({ code: 'RESERVATION_CAPACITY_EXCEEDED', availableSeats: 4 });
    await expect(reservationRepository.findById(reservation.id)).resolves.toMatchObject({
      seatCount: 4,
    });
  });

  it('cancela, libera asientos y elimina definitivamente solo registros cancelados', async () => {
    const reservation = await createUseCase().execute(
      trip.id,
      makeReservationInput(points, { seatCount: 3 }),
    );
    const deleteReservation = new DeleteReservation(reservationRepository);
    await expect(deleteReservation.execute(reservation.id)).rejects.toMatchObject({
      code: 'RESERVATION_DELETE_BLOCKED',
    });

    const cancelled = await new CancelReservation(reservationRepository, testClock).execute(
      reservation.id,
    );
    expect(cancelled.status).toBe(RESERVATION_STATUS.CANCELLED);
    await expect(tripRepository.getConfirmedSeatCount(trip.id)).resolves.toBe(0);
    await createUseCase().execute(trip.id, makeReservationInput(points, { seatCount: 4 }));

    await deleteReservation.execute(reservation.id);
    await expect(reservationRepository.findById(reservation.id)).resolves.toBeNull();
    await expect(tripRepository.getConfirmedSeatCount(trip.id)).resolves.toBe(4);
  });

  it('conserva precios independientes y guarda ubicaciones personalizadas sin cambiar la ruta', async () => {
    const customPrice = await createUseCase().execute(
      trip.id,
      makeReservationInput(points, { pricePerPerson: 12500 }),
    );
    const defaultPrice = await createUseCase().execute(trip.id, makeReservationInput(points));
    expect(customPrice.pricePerPerson).toBe(12500);
    expect(defaultPrice.pricePerPerson).toBe(20000);
    expect((await tripRepository.findById(trip.id))?.pricePerPerson).toBe(20000);

    await expect(
      createUseCase().execute(
        trip.id,
        makeReservationInput(points, {
          boardingPointId: null,
          boardingCustom: 'Casa de Ana',
        }),
      ),
    ).rejects.toMatchObject({ code: 'CUSTOM_LOCATIONS_NOT_CONFIRMED' });
    const custom = await createUseCase().execute(
      trip.id,
      makeReservationInput(points, {
        boardingPointId: null,
        boardingCustom: '  Casa de Ana ',
        customLocationsConfirmed: true,
      }),
    );
    expect(custom).toMatchObject({ boardingPointId: null, boardingCustom: 'Casa de Ana' });
    await expect(pointRepository.findByTripId(trip.id)).resolves.toEqual(points);
  });

  it('rechaza puntos ajenos y ascenso oficial posterior o igual al descenso', async () => {
    const otherTrip = await createTestTrip(database);
    const otherPoints = await pointRepository.saveRoute(
      otherTrip.id,
      makeNewRoutePoints(otherTrip.id),
    );
    await expect(
      createUseCase().execute(
        trip.id,
        makeReservationInput(points, { boardingPointId: otherPoints[0]!.id }),
      ),
    ).rejects.toMatchObject({ code: 'INVALID_RESERVATION_ROUTE' });
    await expect(
      createUseCase().execute(
        trip.id,
        makeReservationInput(points, {
          boardingPointId: points[2]!.id,
          dropoffPointId: points[0]!.id,
        }),
      ),
    ).rejects.toMatchObject({ code: 'INVALID_RESERVATION_ROUTE' });
    await expect(reservationRepository.findByTripId(trip.id)).resolves.toHaveLength(0);
  });


  it('revalida capacidad en transacciones exclusivas ante creaciones concurrentes', async () => {
    trip = await tripRepository.save({ ...trip, capacity: 1 });
    const results = await Promise.allSettled([
      reservationRepository.create(makeNewReservation(trip.id, points)),
      reservationRepository.create(
        makeNewReservation(trip.id, points, { passengerName: 'Pasajero concurrente' }),
      ),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    const rejected = results.find((result) => result.status === 'rejected');
    expect(rejected).toMatchObject({
      reason: { code: 'RESERVATION_CAPACITY_EXCEEDED', availableSeats: 0 },
    });
    await expect(reservationRepository.findByTripId(trip.id)).resolves.toHaveLength(1);
    await expect(tripRepository.getConfirmedSeatCount(trip.id)).resolves.toBe(1);
  });

  it('impide reducir la capacidad del viaje por debajo de los asientos confirmados', async () => {
    await createUseCase().execute(trip.id, makeReservationInput(points, { seatCount: 3 }));
    const updateCapacity = new UpdateTripCapacity(tripRepository, testClock);
    await expect(updateCapacity.execute(trip.id, 2)).rejects.toMatchObject({
      code: 'INSUFFICIENT_CAPACITY',
      occupiedSeats: 3,
      proposedCapacity: 2,
    });
    await expect(updateCapacity.execute(trip.id, 3)).resolves.toMatchObject({ capacity: 3 });
  });
});

