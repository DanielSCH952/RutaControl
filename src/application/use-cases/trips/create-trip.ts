import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip, TripDetailsInput } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { validateTripDetails } from '@/domain/services/trip.service';

import { type Clock, systemClock } from './trip-use-case.helpers';

export class CreateTrip {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(input: TripDetailsInput): Promise<Trip> {
    const details = validateTripDetails(input);
    const timestamp = this.clock().toISOString();

    return this.tripRepository.create({
      ...details,
      status: TRIP_STATUS.SCHEDULED,
      historyReservationCount: 0,
      historySeatCount: 0,
      historySnapshotAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}
