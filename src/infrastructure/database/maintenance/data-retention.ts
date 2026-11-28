import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  DataMaintenanceRepository,
  DataMaintenanceResult,
} from '@/application/repositories/data-maintenance.repository';
import { getConfirmedReservationSummary } from '../repositories/sqlite.helpers';

type ExpiredTripRow = {
  id: number;
  history_snapshot_at: string | null;
};

export class SQLiteDataRetentionService implements DataMaintenanceRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async purgeExpiredReservations(
    cutoffDate: string,
    snapshotAt: string,
  ): Promise<DataMaintenanceResult> {
    let processedTripCount = 0;
    let deletedReservationCount = 0;

    await this.database.withTransactionAsync(async () => {
      const expiredTrips = await this.database.getAllAsync<ExpiredTripRow>(
        `SELECT t.id, t.history_snapshot_at
         FROM trips t
         WHERE t.travel_date < ?
           AND EXISTS (SELECT 1 FROM reservations r WHERE r.trip_id = t.id)
         ORDER BY t.id ASC;`,
        cutoffDate,
      );

      for (const trip of expiredTrips) {
        if (trip.history_snapshot_at === null) {
          const summary = await getConfirmedReservationSummary(this.database, trip.id);
          const updateResult = await this.database.runAsync(
            `UPDATE trips SET
               history_reservation_count = ?,
               history_seat_count = ?,
               history_snapshot_at = ?
             WHERE id = ?;`,
            summary.confirmedReservationCount,
            summary.confirmedSeatCount,
            snapshotAt,
            trip.id,
          );
          if (updateResult.changes !== 1) {
            throw new Error(`No se pudo conservar el resumen histórico del viaje ${trip.id}.`);
          }
        }

        const deleteResult = await this.database.runAsync(
          'DELETE FROM reservations WHERE trip_id = ?;',
          trip.id,
        );
        deletedReservationCount += deleteResult.changes;
        processedTripCount += 1;
      }
    });

    return { processedTripCount, deletedReservationCount };
  }
}
