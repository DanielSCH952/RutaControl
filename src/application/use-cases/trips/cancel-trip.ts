import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { assertTripCanBeCancelled } from '@/domain/services/trip.service';

import { type Clock, getRequiredTrip, systemClock } from './trip-use-case.helpers';

export class CancelTrip {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number): Promise<Trip> {
    const currentTrip = await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);

    assertTripCanBeCancelled(occupiedSeats);

    return this.tripRepository.save({
      ...currentTrip,
      status: TRIP_STATUS.CANCELLED,
      updatedAt: this.clock().toISOString(),
    });
  }
}
