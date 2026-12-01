import type { Reservation } from '@/domain/entities/reservation';
import type { RoutePoint } from '@/domain/entities/route-point';
import { RESERVATION_STATUS, type ReservationStatus } from '@/domain/enums/reservation-status';

export function formatReservationStatus(status: ReservationStatus): string {
  return status === RESERVATION_STATUS.CONFIRMED ? 'Confirmada' : 'Cancelada';
}

export function canShowReservationCancellation(reservation: Reservation): boolean {
  return reservation.status === RESERVATION_STATUS.CONFIRMED;
}

export function getReservationLocation(
  pointId: number | null,
  custom: string | null,
  routePoints: RoutePoint[],
): string {
  if (custom) {
    return `${custom} (personalizada)`;
  }
  return routePoints.find((point) => point.id === pointId)?.name ?? 'Punto oficial no disponible';
}

export function formatReservationTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}