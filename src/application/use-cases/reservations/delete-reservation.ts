import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import { assertReservationCanBeDeleted } from '@/domain/services/reservation.service';
import { getRequiredReservation } from './reservation-use-case.helpers';

export class DeleteReservation {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  async execute(reservationId: number): Promise<void> {
    const reservation = await getRequiredReservation(this.reservationRepository, reservationId);
    assertReservationCanBeDeleted(reservation);
    await this.reservationRepository.delete(reservationId);
  }
}
