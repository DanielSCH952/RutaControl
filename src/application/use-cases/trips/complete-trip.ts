import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';

import { type Clock, getRequiredTrip, systemClock } from './trip-use-case.helpers';

export class CompleteTrip {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number): Promise<Trip> {
    const currentTrip = await getRequiredTrip(this.tripRepository, tripId);
    const completedTrip: Trip = {
      ...currentTrip,
      status: TRIP_STATUS.COMPLETED,
      updatedAt: this.clock().toISOString(),
    };

    return this.tripRepository.save(completedTrip);
  }
}
