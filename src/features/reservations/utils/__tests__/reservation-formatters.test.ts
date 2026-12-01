import {
  canShowReservationCancellation,
  formatReservationStatus,
  formatReservationTimestamp,
  getReservationLocation,
} from '@/features/reservations/utils/reservation-formatters';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';

describe('presentación de reservaciones', () => {
  it('distingue estados y solo habilita cancelar una confirmada', () => {
    const confirmed = makeReservation();
    const cancelled = makeReservation({ status: 'CANCELLED' });
    expect(formatReservationStatus(confirmed.status)).toBe('Confirmada');
    expect(formatReservationStatus(cancelled.status)).toBe('Cancelada');
    expect(canShowReservationCancellation(confirmed)).toBe(true);
    expect(canShowReservationCancellation(cancelled)).toBe(false);
  });

  it('resuelve puntos oficiales, personalizados y referencias faltantes', () => {
    const points = makeRoutePoints();
    expect(getReservationLocation(2, null, points)).toBe('Centro');
    expect(getReservationLocation(null, 'Frente al mercado', points)).toBe(
      'Frente al mercado (personalizada)',
    );
    expect(getReservationLocation(99, null, points)).toBe('Punto oficial no disponible');
  });

  it('conserva una fecha desconocida en lugar de mostrar Invalid Date', () => {
    expect(formatReservationTimestamp('fecha-desconocida')).toBe('fecha-desconocida');
  });
});