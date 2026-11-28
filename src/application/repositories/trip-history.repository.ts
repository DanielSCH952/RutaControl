import type { TripHistorySummary } from '@/domain/entities/trip-history';

export interface TripHistoryRepository {
  findAll(): Promise<TripHistorySummary[]>;
  findByTripId(tripId: number): Promise<TripHistorySummary | null>;
}
