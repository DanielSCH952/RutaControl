import type { SQLiteDatabase } from 'expo-sqlite';

type OccupiedSeatsRow = {
  occupied_seats: number;
};

export async function getConfirmedSeatCount(
  database: SQLiteDatabase,
  tripId: number,
): Promise<number> {
  const row = await database.getFirstAsync<OccupiedSeatsRow>(
    `SELECT COALESCE(SUM(seat_count), 0) AS occupied_seats
     FROM reservations
     WHERE trip_id = ? AND status = 'CONFIRMED';`,
    tripId,
  );

  return row?.occupied_seats ?? 0;
}
