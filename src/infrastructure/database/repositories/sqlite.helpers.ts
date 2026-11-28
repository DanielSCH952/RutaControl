import type { SQLiteDatabase } from 'expo-sqlite';

type ConfirmedReservationSummaryRow = {
  confirmed_reservations: number;
  occupied_seats: number;
};

export type ConfirmedReservationSummary = {
  confirmedReservationCount: number;
  confirmedSeatCount: number;
};

export async function getConfirmedReservationSummary(
  database: SQLiteDatabase,
  tripId: number,
): Promise<ConfirmedReservationSummary> {
  const row = await database.getFirstAsync<ConfirmedReservationSummaryRow>(
    `SELECT
       COUNT(id) AS confirmed_reservations,
       COALESCE(SUM(seat_count), 0) AS occupied_seats
     FROM reservations
     WHERE trip_id = ? AND status = 'CONFIRMED';`,
    tripId,
  );

  return {
    confirmedReservationCount: row?.confirmed_reservations ?? 0,
    confirmedSeatCount: row?.occupied_seats ?? 0,
  };
}

export async function getConfirmedSeatCount(
  database: SQLiteDatabase,
  tripId: number,
): Promise<number> {
  const summary = await getConfirmedReservationSummary(database, tripId);
  return summary.confirmedSeatCount;
}
