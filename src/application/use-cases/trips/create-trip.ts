import type { SettingsRepository } from '@/application/repositories/settings.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import { DEFAULT_SETTINGS } from '@/domain/entities/settings';
import type { CreateTripInput, Trip } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { validateTripDetails } from '@/domain/services/trip.service';

import { type Clock, systemClock } from './trip-use-case.helpers';

export class CreateTrip {
  constructor(
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
    private readonly settingsRepository?: SettingsRepository,
  ) {}

  async execute(input: CreateTripInput): Promise<Trip> {
    const settings = this.settingsRepository
      ? await this.settingsRepository.get()
      : DEFAULT_SETTINGS;
    const details = validateTripDetails({
      ...input,
      capacity: input.capacity ?? settings.defaultCapacity,
      contactPhone1:
        input.contactPhone1 === undefined
          ? settings.defaultContactPhone1
          : input.contactPhone1,
      contactPhone2:
        input.contactPhone2 === undefined
          ? settings.defaultContactPhone2
          : input.contactPhone2,
    });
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
