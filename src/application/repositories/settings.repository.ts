import type { AppSettings } from '@/domain/entities/settings';

export interface SettingsRepository {
  get(): Promise<AppSettings>;
  save(settings: AppSettings, updatedAt: string): Promise<void>;
}
