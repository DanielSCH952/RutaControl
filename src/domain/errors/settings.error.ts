export class SettingsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SettingsError';
  }

  readonly code = 'INVALID_SETTINGS' as const;
}
