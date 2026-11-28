import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip, TripDetailsInput } from '@/domain/entities/trip';
import {
  assertCapacityIsAvailable,
  assertTripUpdateIsAllowed,
  validateTripDetails,
} from '@/domain/services/trip.service';

import { type Clock, getRequiredTrip, systemClock } from './trip-use-case.helpers';

export class UpdateTrip {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number, input: TripDetailsInput): Promise<Trip> {
    const currentTrip = await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    const details = validateTripDetails(input);
    const updatedTrip: Trip = {
      ...currentTrip,
      ...details,
      updatedAt: this.clock().toISOString(),
    };

    assertTripUpdateIsAllowed(currentTrip, updatedTrip, occupiedSeats);
    assertCapacityIsAvailable(updatedTrip.capacity, occupiedSeats);

    return this.tripRepository.save(updatedTrip);
  }
}
