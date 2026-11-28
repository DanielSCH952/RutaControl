import type { TripHistoryRepository } from '@/application/repositories/trip-history.repository';
import type { TripHistorySummary } from '@/domain/entities/trip-history';
import { TripNotFoundError } from '@/domain/errors/trip.error';

export class GetTripHistorySummary {
  constructor(private readonly tripHistoryRepository: TripHistoryRepository) {}

  async execute(tripId: number): Promise<TripHistorySummary> {
    const summary = await this.tripHistoryRepository.findByTripId(tripId);
    if (!summary) {
      throw new TripNotFoundError(tripId);
    }

    return summary;
  }
}
