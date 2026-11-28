import type { AppSettings } from '../entities/settings';
import { SettingsError } from '../errors/settings.error';

function normalizePhone(phone: string | null | undefined): string | null {
  const normalized = phone?.trim();
  return normalized ? normalized : null;
}

export function validateSettings(settings: AppSettings): AppSettings {
  if (!Number.isSafeInteger(settings.defaultCapacity) || settings.defaultCapacity <= 0) {
    throw new SettingsError('La capacidad predeterminada debe ser un entero mayor que cero.');
  }

  return {
    defaultCapacity: settings.defaultCapacity,
    defaultContactPhone1: normalizePhone(settings.defaultContactPhone1),
    defaultContactPhone2: normalizePhone(settings.defaultContactPhone2),
  };
}
