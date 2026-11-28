import type { TripHistoryRepository } from '@/application/repositories/trip-history.repository';
import type { TripHistorySummary } from '@/domain/entities/trip-history';

export class GetTripHistory {
  constructor(private readonly tripHistoryRepository: TripHistoryRepository) {}

  execute(): Promise<TripHistorySummary[]> {
    return this.tripHistoryRepository.findAll();
  }
}
