import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type { Reservation } from '@/domain/entities/reservation';
import { ReservationNotFoundError } from '@/domain/errors/reservation.error';

export async function getRequiredReservation(
  repository: ReservationRepository,
  reservationId: number,
): Promise<Reservation> {
  const reservation = await repository.findById(reservationId);
  if (!reservation) {
    throw new ReservationNotFoundError(reservationId);
  }
  return reservation;
}
