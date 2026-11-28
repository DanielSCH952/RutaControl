import { CancelTrip } from '@/application/use-cases/trips/cancel-trip';
import { CompleteTrip } from '@/application/use-cases/trips/complete-trip';
import { CreateTrip } from '@/application/use-cases/trips/create-trip';
import { GetTripById } from '@/application/use-cases/trips/get-trip-by-id';
import { GetTrips } from '@/application/use-cases/trips/get-trips';
import { UpdateTripCapacity } from '@/application/use-cases/trips/update-trip-capacity';
import { UpdateTrip } from '@/application/use-cases/trips/update-trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { TripNotFoundError } from '@/domain/errors/trip.error';

import {
  InMemoryTripRepository,
  makeTrip,
  makeTripInput,
  TEST_TIMESTAMP,
  testClock,
} from '@/testing/trip-test.helpers';

describe('casos de uso de viajes', () => {
  let repository: InMemoryTripRepository;

  beforeEach(() => {
    repository = new InMemoryTripRepository();
  });

  it('crea un viaje programado con historial inicial y marcas de tiempo', async () => {
    const createTrip = new CreateTrip(repository, testClock);

    const trip = await createTrip.execute(makeTripInput());

    expect(trip).toMatchObject({
      id: 1,
      origin: 'Huejutla',
      destination: 'Pachuca',
      contactPhone1: '2311464675',
      notes: 'Salida puntual',
      status: TRIP_STATUS.SCHEDULED,
      historyReservationCount: 0,
      historySeatCount: 0,
      historySnapshotAt: null,
      createdAt: TEST_TIMESTAMP,
      updatedAt: TEST_TIMESTAMP,
    });
    await expect(new GetTripById(repository).execute(trip.id)).resolves.toEqual(trip);
    await expect(new GetTrips(repository).execute()).resolves.toEqual([trip]);
  });

  it('edita todos los datos generales cuando no hay reservaciones confirmadas', async () => {
    repository.seed(makeTrip());
    const updateTrip = new UpdateTrip(repository, testClock);

    const updatedTrip = await updateTrip.execute(
      1,
      makeTripInput({
        origin: 'Tulancingo',
        travelDate: '2026-12-20',
        pricePerPerson: 18000,
      }),
    );

    expect(updatedTrip).toMatchObject({
      origin: 'Tulancingo',
      travelDate: '2026-12-20',
      pricePerPerson: 18000,
      updatedAt: TEST_TIMESTAMP,
    });
  });

  it('con reservaciones permite contactos y observaciones, pero bloquea el precio', async () => {
    repository.seed(makeTrip());
    repository.setConfirmedSeats(1, 4);
    const updateTrip = new UpdateTrip(repository, testClock);

    const contactUpdate = await updateTrip.execute(
      1,
      makeTripInput({ contactPhone1: '2310000000', notes: 'Nuevo contacto' }),
    );

    expect(contactUpdate.contactPhone1).toBe('2310000000');
    expect(contactUpdate.notes).toBe('Nuevo contacto');
    await expect(
      updateTrip.execute(1, makeTripInput({ pricePerPerson: 19000 })),
    ).rejects.toMatchObject({ code: 'TRIP_EDIT_LOCKED' });
  });

  it('marca un viaje como finalizado sin alterar sus datos generales', async () => {
    repository.seed(makeTrip());
    repository.setConfirmedSeats(1, 4);

    const completedTrip = await new CompleteTrip(repository, testClock).execute(1);

    expect(completedTrip.status).toBe(TRIP_STATUS.COMPLETED);
    expect(completedTrip.capacity).toBe(15);
    expect(completedTrip.pricePerPerson).toBe(20000);
  });

  it('cancela un viaje sin reservaciones confirmadas', async () => {
    repository.seed(makeTrip());

    const cancelledTrip = await new CancelTrip(repository, testClock).execute(1);

    expect(cancelledTrip.status).toBe(TRIP_STATUS.CANCELLED);
  });

  it('rechaza la cancelación con reservaciones confirmadas', async () => {
    repository.seed(makeTrip());
    repository.setConfirmedSeats(1, 2);

    await expect(new CancelTrip(repository, testClock).execute(1)).rejects.toMatchObject({
      code: 'TRIP_CANCELLATION_BLOCKED',
    });
    await expect(new GetTripById(repository).execute(1)).resolves.toMatchObject({
      status: TRIP_STATUS.SCHEDULED,
    });
  });

  it('actualiza capacidad si no queda por debajo de los asientos ocupados', async () => {
    repository.seed(makeTrip());
    repository.setConfirmedSeats(1, 8);
    const updateCapacity = new UpdateTripCapacity(repository, testClock);

    await expect(updateCapacity.execute(1, 8)).resolves.toMatchObject({ capacity: 8 });
    await expect(updateCapacity.execute(1, 7)).rejects.toMatchObject({
      code: 'INSUFFICIENT_CAPACITY',
      occupiedSeats: 8,
      proposedCapacity: 7,
    });
  });

  it('valida capacidad en la edición general', async () => {
    repository.seed(makeTrip());
    repository.setConfirmedSeats(1, 5);

    await expect(
      new UpdateTrip(repository, testClock).execute(1, makeTripInput({ capacity: 4 })),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_CAPACITY' });
  });

  it('informa cuando el viaje no existe', async () => {
    await expect(new GetTripById(repository).execute(99)).rejects.toBeInstanceOf(
      TripNotFoundError,
    );
    await expect(new CompleteTrip(repository).execute(99)).rejects.toMatchObject({
      code: 'TRIP_NOT_FOUND',
    });
  });
});
