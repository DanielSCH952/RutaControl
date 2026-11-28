import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip } from '@/domain/entities/trip';

import { getRequiredTrip } from './trip-use-case.helpers';

export class GetTripById {
  constructor(private readonly tripRepository: TripRepository) {}

  execute(tripId: number): Promise<Trip> {
    return getRequiredTrip(this.tripRepository, tripId);
  }
}
