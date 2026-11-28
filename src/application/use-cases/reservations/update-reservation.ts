import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Reservation, ReservationInput } from '@/domain/entities/reservation';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import {
  assertReservationCanBeUpdated,
  assertReservationCapacity,
  assertReservationLocationsAreValid,
  validateReservationDetails,
} from '@/domain/services/reservation.service';
import { getRequiredTrip, type Clock, systemClock } from '../trips/trip-use-case.helpers';
import { getRequiredReservation } from './reservation-use-case.helpers';

export class UpdateReservation {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly tripRepository: TripRepository,
    private readonly routePointRepository: RoutePointRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(reservationId: number, input: ReservationInput): Promise<Reservation> {
    const current = await getRequiredReservation(this.reservationRepository, reservationId);
    assertReservationCanBeUpdated(current);
    const trip = await getRequiredTrip(this.tripRepository, current.tripId);
    const details = validateReservationDetails(input, current.pricePerPerson);
    const routePoints = await this.routePointRepository.findByTripId(current.tripId);
    assertReservationLocationsAreValid(details, current.tripId, routePoints);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(current.tripId);
    assertReservationCapacity(
      trip.capacity,
      occupiedSeats,
      details.seatCount,
      current.seatCount,
    );

    return this.reservationRepository.save({
      ...current,
      ...details,
      status: RESERVATION_STATUS.CONFIRMED,
      updatedAt: this.clock().toISOString(),
    });
  }
}
