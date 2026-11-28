export type DataMaintenanceResult = {
  processedTripCount: number;
  deletedReservationCount: number;
};

export interface DataMaintenanceRepository {
  purgeExpiredReservations(
    cutoffDate: string,
    snapshotAt: string,
  ): Promise<DataMaintenanceResult>;
}
