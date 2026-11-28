import type { TripHistorySummary } from '@/domain/entities/trip-history';
import type { TripStatus } from '@/domain/enums/trip-status';

export type TripHistoryRow = {
  trip_id: number;
  status: TripStatus;
  travel_date: string;
  origin: string;
  destination: string;
  price_per_person: number;
  capacity: number;
  confirmed_reservation_count: number;
  confirmed_seat_count: number;
  history_snapshot_at: string | null;
};

export function mapTripHistoryRow(row: TripHistoryRow): TripHistorySummary {
  return {
    tripId: row.trip_id,
    status: row.status,
    travelDate: row.travel_date,
    origin: row.origin,
    destination: row.destination,
    pricePerPerson: row.price_per_person,
    capacity: row.capacity,
    confirmedReservationCount: row.confirmed_reservation_count,
    confirmedSeatCount: row.confirmed_seat_count,
    snapshotAt: row.history_snapshot_at,
  };
}
