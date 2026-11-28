import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type { Reservation } from '@/domain/entities/reservation';
import { getRequiredReservation } from './reservation-use-case.helpers';

export class GetReservationById {
  constructor(private readonly reservationRepository: ReservationRepository) {}

  execute(reservationId: number): Promise<Reservation> {
    return getRequiredReservation(this.reservationRepository, reservationId);
  }
}
