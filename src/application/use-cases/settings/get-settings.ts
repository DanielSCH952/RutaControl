import type { SettingsRepository } from '@/application/repositories/settings.repository';
import type { AppSettings } from '@/domain/entities/settings';

export class GetSettings {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  execute(): Promise<AppSettings> {
    return this.settingsRepository.get();
  }
}
