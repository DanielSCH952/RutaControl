import type { Trip } from '@/domain/entities/trip';
import type { TripStatus } from '@/domain/enums/trip-status';

export type TripRow = {
  id: number;
  origin: string;
  destination: string;
  travel_date: string;
  departure_time: string;
  price_per_person: number;
  capacity: number;
  contact_phone_1: string | null;
  contact_phone_2: string | null;
  notes: string | null;
  status: TripStatus;
  history_reservation_count: number;
  history_seat_count: number;
  history_snapshot_at: string | null;
  created_at: string;
  updated_at: string;
};

export function mapTripRow(row: TripRow): Trip {
  return {
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    travelDate: row.travel_date,
    departureTime: row.departure_time,
    pricePerPerson: row.price_per_person,
    capacity: row.capacity,
    contactPhone1: row.contact_phone_1,
    contactPhone2: row.contact_phone_2,
    notes: row.notes,
    status: row.status,
    historyReservationCount: row.history_reservation_count,
    historySeatCount: row.history_seat_count,
    historySnapshotAt: row.history_snapshot_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
