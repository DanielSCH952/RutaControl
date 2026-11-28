import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type { Reservation } from '@/domain/entities/reservation';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { assertReservationCanBeCancelled } from '@/domain/services/reservation.service';
import { type Clock, systemClock } from '../trips/trip-use-case.helpers';
import { getRequiredReservation } from './reservation-use-case.helpers';

export class CancelReservation {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(reservationId: number): Promise<Reservation> {
    const current = await getRequiredReservation(this.reservationRepository, reservationId);
    assertReservationCanBeCancelled(current);
    return this.reservationRepository.save({
      ...current,
      status: RESERVATION_STATUS.CANCELLED,
      updatedAt: this.clock().toISOString(),
    });
  }
}
