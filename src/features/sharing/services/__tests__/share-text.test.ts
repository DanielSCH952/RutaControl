import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import {
  buildReservationShareText,
  buildTripShareText,
} from '@/features/sharing/services/share-text';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

describe('texto para compartir una reservación individual', () => {
  it('incluye los datos requeridos para compartir con el pasajero', () => {
    const text = buildReservationShareText({
      trip: makeTrip({ id: 7, travelDate: '2026-12-15' }),
      reservation: makeReservation({ tripId: 7, passengerName: 'Ana Pérez', seatCount: 2 }),
      routePoints: makeRoutePoints(7),
    });

    expect(text).toContain('Viaje: Huejutla → Pachuca');
    expect(text).toContain('Fecha:');
    expect(text).toContain('2026');
    expect(text).toContain('Pasajero: Ana Pérez');
    expect(text).toContain('Asientos: 2');
    expect(text).toContain('Hora de abordaje: 06:40 h');
    expect(text).toContain('Lugar de ascenso: Huejutla');
    expect(text).toContain('Lugar de descenso: Pachuca');
    expect(text).toContain('Precio por persona: $200.00');
    expect(text).toContain('Total: $400.00');
  });

  it('incluye ubicaciones personalizadas con su etiqueta', () => {
    const text = buildReservationShareText({
      trip: makeTrip({ id: 7 }),
      reservation: makeReservation({
        tripId: 7,
        boardingPointId: null,
        boardingCustom: 'Frente al mercado',
      }),
      routePoints: makeRoutePoints(7),
    });

    expect(text).toContain('Lugar de ascenso: Frente al mercado (personalizada)');
  });
});

describe('texto para compartir la lista del viaje', () => {
  it('muestra los datos del viaje y un bloque por cada pasajero confirmado', () => {
    const text = buildTripShareText({
      trip: makeTrip({ id: 7, departureTime: '06:40' }),
      reservations: [
        makeReservation({ id: 1, tripId: 7, passengerName: 'Ana Pérez', seatCount: 2 }),
        makeReservation({
          id: 2,
          tripId: 7,
          passengerName: 'Beto López',
          seatCount: 1,
          boardingTime: '07:00',
          boardingPointId: 2,
        }),
        makeReservation({
          id: 3,
          tripId: 7,
          passengerName: 'Oculta',
          status: RESERVATION_STATUS.CANCELLED,
        }),
      ],
      routePoints: makeRoutePoints(7),
    });

    expect(text).not.toBeNull();
    expect(text).toContain('Lista de pasajeros: Huejutla → Pachuca');
    expect(text).toContain('Salida: 06:40 h');
    expect(text).toContain('Precio por persona: $200.00');
    expect(text).toContain('Reservaciones confirmadas: 2 (3 asientos)');
    expect(text).toContain('1. Ana Pérez');
    expect(text).toContain('2. Beto López');
    expect(text).toContain('Abordaje: 07:00 h — Centro');
    expect(text).not.toContain('Oculta');
  });

  it('devuelve null cuando el viaje no tiene reservaciones confirmadas', () => {
    const text = buildTripShareText({
      trip: makeTrip({ id: 7 }),
      reservations: [makeReservation({ id: 1, tripId: 7, status: RESERVATION_STATUS.CANCELLED })],
      routePoints: makeRoutePoints(7),
    });

    expect(text).toBeNull();
  });
});
