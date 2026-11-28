import type { DataMaintenanceRepository } from '@/application/repositories/data-maintenance.repository';
import { RunDataMaintenance } from '@/application/use-cases/maintenance/run-data-maintenance';

describe('RunDataMaintenance', () => {
  it('usa una única fecha controlada para el límite y el snapshot', async () => {
    const purgeExpiredReservations = jest.fn().mockResolvedValue({
      processedTripCount: 2,
      deletedReservationCount: 5,
    });
    const repository: DataMaintenanceRepository = { purgeExpiredReservations };
    const clock = () => new Date(2026, 10, 27, 12, 30);

    await expect(new RunDataMaintenance(repository, clock).execute()).resolves.toEqual({
      processedTripCount: 2,
      deletedReservationCount: 5,
    });
    expect(purgeExpiredReservations).toHaveBeenCalledWith(
      '2026-11-13',
      clock().toISOString(),
    );
  });
});
