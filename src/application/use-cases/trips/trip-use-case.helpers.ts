import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip } from '@/domain/entities/trip';
import { TripNotFoundError } from '@/domain/errors/trip.error';

export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

export async function getRequiredTrip(
  repository: TripRepository,
  tripId: number,
): Promise<Trip> {
  const trip = await repository.findById(tripId);

  if (!trip) {
    throw new TripNotFoundError(tripId);
  }

  return trip;
}
