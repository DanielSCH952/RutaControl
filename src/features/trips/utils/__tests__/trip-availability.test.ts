import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { getTripActions, getTripAvailability } from '@/features/trips/utils/trip-availability';
import { centsToPriceInput, parseTripId, priceInputToCents } from '@/features/trips/utils/trip-formatters';
import { makeReservation } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

describe('disponibilidad y acciones de presentación', () => {
  it('suma solo reservaciones confirmadas y usa el cálculo de dominio', () => {
    const reservations = [
      makeReservation({ id: 1, seatCount: 2 }),
      makeReservation({ id: 2, seatCount: 3 }),
      makeReservation({ id: 3, seatCount: 8, status: RESERVATION_STATUS.CANCELLED }),
    ];

    expect(getTripAvailability(makeTrip({ capacity: 15 }), reservations)).toEqual({
      occupiedSeats: 5,
      availableSeats: 10,
    });
  });

  it('permite todas las acciones de un viaje programado sin ocupación', () => {
    expect(getTripActions(makeTrip(), 0)).toEqual({
      canEdit: true,
      canComplete: true,
      canCancel: true,
    });
  });

  it('impide cancelar con asientos confirmados', () => {
    expect(getTripActions(makeTrip(), 1)).toMatchObject({ canCancel: false });
  });

  it.each([TRIP_STATUS.COMPLETED, TRIP_STATUS.CANCELLED])(
    'convierte un viaje %s en solo consulta',
    (status) => {
      expect(getTripActions(makeTrip({ status }), 0)).toEqual({
        canEdit: false,
        canComplete: false,
        canCancel: false,
      });
    },
  );
});

describe('conversiones de presentación', () => {
  it('convierte pesos a centavos sin aritmética decimal', () => {
    expect(priceInputToCents('150.50')).toBe(15050);
    expect(priceInputToCents('150,50')).toBe(15050);
    expect(centsToPriceInput(15050)).toBe('150.50');
  });

  it.each([
    ['1', 1],
    [['42'], 42],
    ['0', null],
    ['abc', null],
    ['-1', null],
    [undefined, null],
  ])('normaliza el identificador %j', (input, expected) => {
    expect(parseTripId(input)).toBe(expected);
  });
});
