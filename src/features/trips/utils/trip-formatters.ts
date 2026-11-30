import { TRIP_STATUS, type TripStatus } from '@/domain/enums/trip-status';

const moneyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
});

export function formatMoney(cents: number): string {
  return moneyFormatter.format(cents / 100);
}

export function formatTravelDate(value: string, includeWeekday = true): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return value;
  }

  return new Intl.DateTimeFormat('es-MX', {
    ...(includeWeekday ? { weekday: 'short' as const } : {}),
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatTripStatus(status: TripStatus): string {
  const labels: Record<TripStatus, string> = {
    [TRIP_STATUS.SCHEDULED]: 'Programado',
    [TRIP_STATUS.COMPLETED]: 'Finalizado',
    [TRIP_STATUS.CANCELLED]: 'Cancelado',
  };
  return labels[status];
}

export function centsToPriceInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function priceInputToCents(value: string): number {
  const normalized = value.trim().replace(',', '.');
  const [whole, fraction = ''] = normalized.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function getTodayDateInput(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseTripId(value: string | string[] | undefined): number | null {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (!rawValue || !/^\d+$/.test(rawValue)) {
    return null;
  }

  const tripId = Number(rawValue);
  return Number.isSafeInteger(tripId) && tripId > 0 ? tripId : null;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
