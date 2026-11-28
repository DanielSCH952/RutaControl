import type { Reservation } from '@/domain/entities/reservation';
import type { ReservationStatus } from '@/domain/enums/reservation-status';

export type ReservationRow = {
  id: number;
  trip_id: number;
  passenger_name: string;
  passenger_phone: string | null;
  boarding_point_id: number | null;
  boarding_custom: string | null;
  dropoff_point_id: number | null;
  dropoff_custom: string | null;
  boarding_time: string;
  seat_count: number;
  price_per_person: number;
  status: ReservationStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export function mapReservationRow(row: ReservationRow): Reservation {
  return {
    id: row.id,
    tripId: row.trip_id,
    passengerName: row.passenger_name,
    passengerPhone: row.passenger_phone,
    boardingPointId: row.boarding_point_id,
    boardingCustom: row.boarding_custom,
    dropoffPointId: row.dropoff_point_id,
    dropoffCustom: row.dropoff_custom,
    boardingTime: row.boarding_time,
    seatCount: row.seat_count,
    pricePerPerson: row.price_per_person,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
