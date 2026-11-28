import type { Trip, TripDetailsInput } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { TripCapacityError, TripError } from '@/domain/errors/trip.error';
import {
  assertCapacityIsAvailable,
  assertTripCanBeCancelled,
  assertTripUpdateIsAllowed,
  calculateAvailableSeats,
  validateTripDetails,
} from '@/domain/services/trip.service';

const validInput: TripDetailsInput = {
  origin: '  Huejutla ',
  destination: ' Pachuca ',
  travelDate: '2026-12-15',
  departureTime: '06:40',
  pricePerPerson: 20000,
  capacity: 15,
  contactPhone1: ' ',
  contactPhone2: null,
  notes: undefined,
};

const trip: Trip = {
  id: 1,
  ...validInput,
  origin: 'Huejutla',
  destination: 'Pachuca',
  contactPhone1: null,
  contactPhone2: null,
  notes: null,
  status: TRIP_STATUS.SCHEDULED,
  historyReservationCount: 0,
  historySeatCount: 0,
  historySnapshotAt: null,
  createdAt: '2026-11-27T12:30:00.000Z',
  updatedAt: '2026-11-27T12:30:00.000Z',
};

describe('validación de viajes', () => {
  it('normaliza textos y acepta datos válidos', () => {
    expect(validateTripDetails(validInput)).toEqual({
      origin: 'Huejutla',
      destination: 'Pachuca',
      travelDate: '2026-12-15',
      departureTime: '06:40',
      pricePerPerson: 20000,
      capacity: 15,
      contactPhone1: null,
      contactPhone2: null,
      notes: null,
    });
  });

  it.each([
    [{ travelDate: '15/12/2026' }, 'fecha'],
    [{ travelDate: '2026-02-30' }, 'fecha'],
    [{ departureTime: '24:00' }, 'hora'],
    [{ origin: '   ' }, 'origen'],
    [{ destination: '' }, 'destino'],
    [{ pricePerPerson: -1 }, 'precio'],
    [{ pricePerPerson: 10.5 }, 'precio'],
    [{ capacity: 0 }, 'capacidad'],
    [{ capacity: 1.5 }, 'capacidad'],
  ])('rechaza datos inválidos: %p', (override, fieldName) => {
    expect(() => validateTripDetails({ ...validInput, ...override })).toThrow(fieldName);
  });
});

describe('disponibilidad y capacidad', () => {
  it('calcula disponibilidad sin almacenarla como otro valor', () => {
    expect(calculateAvailableSeats(15, 6)).toBe(9);
  });

  it('acepta una capacidad igual a los asientos ocupados', () => {
    expect(() => assertCapacityIsAvailable(6, 6)).not.toThrow();
  });

  it('informa ocupación y capacidad propuesta cuando son incompatibles', () => {
    expect(() => assertCapacityIsAvailable(5, 6)).toThrow(TripCapacityError);

    try {
      assertCapacityIsAvailable(5, 6);
    } catch (error) {
      expect(error).toMatchObject({
        code: 'INSUFFICIENT_CAPACITY',
        occupiedSeats: 6,
        proposedCapacity: 5,
      });
    }
  });
});

describe('restricciones con reservaciones confirmadas', () => {
  it('bloquea los campos protegidos', () => {
    const updatedTrip = { ...trip, pricePerPerson: 18000 };

    expect(() => assertTripUpdateIsAllowed(trip, updatedTrip, 1)).toThrow(TripError);
    expect(() => assertTripUpdateIsAllowed(trip, updatedTrip, 1)).toThrow(
      'no pueden modificarse',
    );
  });

  it('permite contactos, observaciones y capacidad suficiente', () => {
    const updatedTrip = {
      ...trip,
      contactPhone1: '2310000000',
      notes: 'Actualizado',
      capacity: 20,
    };

    expect(() => assertTripUpdateIsAllowed(trip, updatedTrip, 4)).not.toThrow();
    expect(() => assertCapacityIsAvailable(updatedTrip.capacity, 4)).not.toThrow();
  });

  it('permite guardar valores protegidos sin cambios', () => {
    expect(() => assertTripUpdateIsAllowed(trip, { ...trip }, 3)).not.toThrow();
  });

  it('impide cancelar un viaje con asientos confirmados', () => {
    expect(() => assertTripCanBeCancelled(1)).toThrow('reservaciones confirmadas');
    expect(() => assertTripCanBeCancelled(0)).not.toThrow();
  });
});
