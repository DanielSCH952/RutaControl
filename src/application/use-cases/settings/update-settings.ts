import type { SettingsRepository } from '@/application/repositories/settings.repository';
import type { AppSettings } from '@/domain/entities/settings';
import { validateSettings } from '@/domain/services/settings.service';
import { type Clock, systemClock } from '../trips/trip-use-case.helpers';

export class UpdateSettings {
  constructor(
    private readonly settingsRepository: SettingsRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(input: AppSettings): Promise<AppSettings> {
    const settings = validateSettings(input);
    await this.settingsRepository.save(settings, this.clock().toISOString());
    return settings;
  }
}
