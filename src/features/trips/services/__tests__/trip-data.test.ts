import { TRIP_STATUS } from '@/domain/enums/trip-status';
import {
  createTripWithRoute,
  loadScheduledTrips,
  TripRoutePersistenceError,
  updateTripWithRoute,
} from '@/features/trips/services/trip-data';
import type { AppUseCases } from '@/infrastructure/app-use-cases';
import {
  makeReservation,
  makeRoutePoints,
  makeTripFormValues,
} from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

describe('coordinación de datos para pantallas de viajes', () => {
  it('carga solo viajes programados con su disponibilidad', async () => {
    const scheduled = makeTrip({ id: 1 });
    const completed = makeTrip({ id: 2, status: TRIP_STATUS.COMPLETED });
    const useCases = {
      getTrips: { execute: jest.fn().mockResolvedValue([scheduled, completed]) },
      getReservationsByTrip: {
        execute: jest.fn().mockResolvedValue([makeReservation({ seatCount: 2 })]),
      },
    } as unknown as AppUseCases;

    await expect(loadScheduledTrips(useCases)).resolves.toEqual([
      { trip: scheduled, occupiedSeats: 2, availableSeats: 13 },
    ]);
    expect(useCases.getReservationsByTrip.execute).toHaveBeenCalledTimes(1);
  });

  it('crea el viaje y después su ruta mediante los casos de uso', async () => {
    const trip = makeTrip();
    const createTrip = { execute: jest.fn().mockResolvedValue(trip) };
    const createRoute = { execute: jest.fn().mockResolvedValue(makeRoutePoints()) };
    const useCases = { createTrip, createRoute } as unknown as AppUseCases;

    await expect(createTripWithRoute(useCases, makeTripFormValues())).resolves.toBe(trip);
    expect(createTrip.execute).toHaveBeenCalledWith(
      expect.objectContaining({ pricePerPerson: 20000, capacity: 15 }),
    );
    expect(createRoute.execute).toHaveBeenCalledWith(
      trip.id,
      expect.arrayContaining([
        expect.objectContaining({ pointType: 'ORIGIN' }),
        expect.objectContaining({ pointType: 'DESTINATION' }),
      ]),
    );
  });

  it('identifica el viaje creado cuando falla el guardado de la ruta', async () => {
    const useCases = {
      createTrip: { execute: jest.fn().mockResolvedValue(makeTrip()) },
      createRoute: { execute: jest.fn().mockRejectedValue(new Error('Ruta inválida')) },
    } as unknown as AppUseCases;

    await expect(createTripWithRoute(useCases, makeTripFormValues())).rejects.toMatchObject({
      name: 'TripRoutePersistenceError',
      operation: 'create',
      tripId: 1,
    } satisfies Partial<TripRoutePersistenceError>);
  });

  it('no modifica la ruta cuando hay asientos confirmados', async () => {
    const updateTrip = { execute: jest.fn().mockResolvedValue(makeTrip()) };
    const createRoute = { execute: jest.fn() };
    const useCases = { updateTrip, createRoute } as unknown as AppUseCases;

    await updateTripWithRoute(
      useCases,
      1,
      makeTripFormValues(),
      makeRoutePoints(),
      [makeReservation({ seatCount: 2 })],
      2,
    );

    expect(updateTrip.execute).toHaveBeenCalledTimes(1);
    expect(createRoute.execute).not.toHaveBeenCalled();
  });

  it('conserva los IDs de puntos cuando existen reservaciones canceladas', async () => {
    const points = makeRoutePoints();
    const updateRoutePoint = { execute: jest.fn().mockResolvedValue(points) };
    const createRoute = { execute: jest.fn() };
    const useCases = {
      updateTrip: { execute: jest.fn().mockResolvedValue(makeTrip()) },
      updateRoutePoint,
      createRoute,
    } as unknown as AppUseCases;
    const values = makeTripFormValues({
      notes: 'Nota actualizada',
      originReference: 'Terminal renovada',
    });

    await updateTripWithRoute(
      useCases,
      1,
      values,
      points,
      [makeReservation({ status: 'CANCELLED', seatCount: 2 })],
      0,
    );

    expect(createRoute.execute).not.toHaveBeenCalled();
    expect(updateRoutePoint.execute).toHaveBeenCalledTimes(1);
    expect(updateRoutePoint.execute).toHaveBeenCalledWith(
      1,
      1,
      expect.objectContaining({ reference: 'Terminal renovada' }),
    );
  });
});
