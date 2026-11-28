import type {
  DataMaintenanceRepository,
  DataMaintenanceResult,
} from '@/application/repositories/data-maintenance.repository';
import { getRetentionCutoffDate } from '@/domain/services/data-retention.service';
import { type Clock, systemClock } from '../trips/trip-use-case.helpers';

export class RunDataMaintenance {
  constructor(
    private readonly dataMaintenanceRepository: DataMaintenanceRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  execute(): Promise<DataMaintenanceResult> {
    const referenceDate = this.clock();
    return this.dataMaintenanceRepository.purgeExpiredReservations(
      getRetentionCutoffDate(referenceDate),
      referenceDate.toISOString(),
    );
  }
}
