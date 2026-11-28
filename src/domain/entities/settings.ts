export type AppSettings = {
  defaultCapacity: number;
  defaultContactPhone1: string | null;
  defaultContactPhone2: string | null;
};

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
  defaultCapacity: 15,
  defaultContactPhone1: '2311464675',
  defaultContactPhone2: '2311464234',
};
