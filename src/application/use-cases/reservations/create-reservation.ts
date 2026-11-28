import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Reservation, ReservationInput } from '@/domain/entities/reservation';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import {
  assertReservationCapacity,
  assertReservationLocationsAreValid,
  assertTripCanReceiveReservation,
  validateReservationDetails,
} from '@/domain/services/reservation.service';
import { getRequiredTrip, type Clock, systemClock } from '../trips/trip-use-case.helpers';

export class CreateReservation {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly tripRepository: TripRepository,
    private readonly routePointRepository: RoutePointRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number, input: ReservationInput): Promise<Reservation> {
    const trip = await getRequiredTrip(this.tripRepository, tripId);
    assertTripCanReceiveReservation(trip);
    const details = validateReservationDetails(input, trip.pricePerPerson);
    const routePoints = await this.routePointRepository.findByTripId(tripId);
    assertReservationLocationsAreValid(details, tripId, routePoints);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    assertReservationCapacity(trip.capacity, occupiedSeats, details.seatCount);

    const timestamp = this.clock().toISOString();
    return this.reservationRepository.create({
      ...details,
      tripId,
      status: RESERVATION_STATUS.CONFIRMED,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}
