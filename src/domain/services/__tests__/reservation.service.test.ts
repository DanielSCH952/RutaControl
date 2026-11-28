import type { Reservation, ReservationInput } from '@/domain/entities/reservation';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import {
  assertReservationCanBeDeleted,
  assertReservationCapacity,
  assertReservationLocationsAreValid,
  validateReservationDetails,
} from '@/domain/services/reservation.service';
import { expectDomainError } from '@/testing/domain-test.helpers';
import { makeNewRoutePoints } from '@/testing/sqlite-test.helpers';

const route = makeNewRoutePoints(1).map((point, index) => ({ ...point, id: index + 1 }));
const input: ReservationInput = {
  passengerName: '  Ana Pérez ',
  passengerPhone: ' ',
  boardingPointId: 1,
  dropoffPointId: 3,
  boardingTime: '06:40',
  seatCount: 2,
  customLocationsConfirmed: false,
};

describe('reglas de reservaciones', () => {
  it('normaliza datos, usa el precio del viaje y admite teléfono opcional', () => {
    expect(validateReservationDetails(input, 20000)).toMatchObject({
      passengerName: 'Ana Pérez',
      passengerPhone: null,
      pricePerPerson: 20000,
      seatCount: 2,
    });
  });

  it.each([{ seatCount: 0 }, { seatCount: 1.5 }, { pricePerPerson: -1 }])(
    'rechaza asientos o precio inválidos: %p',
    (override) => {
      expectDomainError(() => validateReservationDetails({ ...input, ...override }, 20000), {
        code: 'INVALID_RESERVATION_DATA',
      });
    },
  );

  it('exige confirmación para ubicaciones personalizadas sin alterar la ruta', () => {
    const customInput = {
      ...input,
      boardingPointId: null,
      boardingCustom: '  Casa de Ana ',
    };
    expectDomainError(() => validateReservationDetails(customInput, 20000), {
      code: 'CUSTOM_LOCATIONS_NOT_CONFIRMED',
    });
    expect(
      validateReservationDetails({ ...customInput, customLocationsConfirmed: true }, 20000),
    ).toMatchObject({ boardingCustom: 'Casa de Ana', boardingPointId: null });
    expect(route).toHaveLength(3);
  });

  it('valida pertenencia y orden de puntos oficiales', () => {
    const details = validateReservationDetails(input, 20000);
    expectDomainError(() => assertReservationLocationsAreValid(details, 2, route), {
      code: 'INVALID_RESERVATION_ROUTE',
    });
    expect(() =>
      assertReservationLocationsAreValid(
        { ...details, boardingPointId: 3, dropoffPointId: 1 },
        1,
        route,
      ),
    ).toThrow('anterior');
  });

  it('valida solo los asientos adicionales al modificar', () => {
    expect(() => assertReservationCapacity(5, 4, 3, 2)).not.toThrow();
    expectDomainError(() => assertReservationCapacity(5, 4, 4, 2), {
      code: 'RESERVATION_CAPACITY_EXCEEDED',
      availableSeats: 3,
    });
  });

  it('permite eliminar únicamente reservaciones canceladas', () => {
    const reservation = {
      id: 1,
      tripId: 1,
      ...validateReservationDetails(input, 20000),
      status: RESERVATION_STATUS.CONFIRMED,
      createdAt: '2026-11-27T12:30:00.000Z',
      updatedAt: '2026-11-27T12:30:00.000Z',
    } satisfies Reservation;
    expectDomainError(() => assertReservationCanBeDeleted(reservation), {
      code: 'RESERVATION_DELETE_BLOCKED',
    });
    expect(() =>
      assertReservationCanBeDeleted({ ...reservation, status: RESERVATION_STATUS.CANCELLED }),
    ).not.toThrow();
  });
});
