import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip } from '@/domain/entities/trip';
import { assertCapacityIsAvailable } from '@/domain/services/trip.service';

import { type Clock, getRequiredTrip, systemClock } from './trip-use-case.helpers';

export class UpdateTripCapacity {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number, capacity: number): Promise<Trip> {
    const currentTrip = await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);

    assertCapacityIsAvailable(capacity, occupiedSeats);

    return this.tripRepository.save({
      ...currentTrip,
      capacity,
      updatedAt: this.clock().toISOString(),
    });
  }
}
