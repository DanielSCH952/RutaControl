import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Reservation } from '@/domain/entities/reservation';
import { getRequiredTrip } from '../trips/trip-use-case.helpers';

export class GetReservationsByTrip {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async execute(tripId: number): Promise<Reservation[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    return this.reservationRepository.findByTripId(tripId);
  }
}
