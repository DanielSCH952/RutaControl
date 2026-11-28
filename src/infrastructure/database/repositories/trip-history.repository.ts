import type { SQLiteDatabase } from 'expo-sqlite';

import type { TripHistoryRepository } from '@/application/repositories/trip-history.repository';
import type { TripHistorySummary } from '@/domain/entities/trip-history';
import {
  mapTripHistoryRow,
  type TripHistoryRow,
} from '@/infrastructure/database/mappers/trip-history.mapper';

const HISTORY_FROM = `
  FROM trips t
  LEFT JOIN reservations r ON r.trip_id = t.id
`;

const HISTORY_COLUMNS = `
  SELECT
    t.id AS trip_id,
    t.status,
    t.travel_date,
    t.origin,
    t.destination,
    t.price_per_person,
    t.capacity,
    CASE
      WHEN t.history_snapshot_at IS NULL
      THEN COUNT(CASE WHEN r.status = 'CONFIRMED' THEN 1 END)
      ELSE t.history_reservation_count
    END AS confirmed_reservation_count,
    CASE
      WHEN t.history_snapshot_at IS NULL
      THEN COALESCE(SUM(CASE WHEN r.status = 'CONFIRMED' THEN r.seat_count ELSE 0 END), 0)
      ELSE t.history_seat_count
    END AS confirmed_seat_count,
    t.history_snapshot_at
`;

export class SQLiteTripHistoryRepository implements TripHistoryRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async findAll(): Promise<TripHistorySummary[]> {
    const rows = await this.database.getAllAsync<TripHistoryRow>(
      `${HISTORY_COLUMNS}
       ${HISTORY_FROM}
       WHERE t.status IN ('COMPLETED', 'CANCELLED')
       GROUP BY t.id
       ORDER BY t.travel_date DESC, t.id DESC;`,
    );
    return rows.map(mapTripHistoryRow);
  }

  async findByTripId(tripId: number): Promise<TripHistorySummary | null> {
    const row = await this.database.getFirstAsync<TripHistoryRow>(
      `${HISTORY_COLUMNS}
       ${HISTORY_FROM}
       WHERE t.id = ? AND t.status IN ('COMPLETED', 'CANCELLED')
       GROUP BY t.id;`,
      tripId,
    );
    return row ? mapTripHistoryRow(row) : null;
  }
}
