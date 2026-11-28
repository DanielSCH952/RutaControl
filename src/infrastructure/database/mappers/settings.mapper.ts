import { DEFAULT_SETTINGS, type AppSettings } from '@/domain/entities/settings';
import { validateSettings } from '@/domain/services/settings.service';

export type SettingRow = {
  key: string;
  value: string;
};

export type PersistedSetting = SettingRow & {
  updatedAt: string;
};

export function createSettingsRows(settings: AppSettings, updatedAt: string): PersistedSetting[] {
  return [
    { key: 'default_capacity', value: String(settings.defaultCapacity), updatedAt },
    {
      key: 'default_contact_phone_1',
      value: settings.defaultContactPhone1 ?? '',
      updatedAt,
    },
    {
      key: 'default_contact_phone_2',
      value: settings.defaultContactPhone2 ?? '',
      updatedAt,
    },
  ];
}

export function mapSettingsRows(rows: SettingRow[]): AppSettings {
  const values = new Map(rows.map((row) => [row.key, row.value]));
  return validateSettings({
    defaultCapacity: Number(values.get('default_capacity') ?? DEFAULT_SETTINGS.defaultCapacity),
    defaultContactPhone1:
      values.get('default_contact_phone_1') ?? DEFAULT_SETTINGS.defaultContactPhone1,
    defaultContactPhone2:
      values.get('default_contact_phone_2') ?? DEFAULT_SETTINGS.defaultContactPhone2,
  });
}
