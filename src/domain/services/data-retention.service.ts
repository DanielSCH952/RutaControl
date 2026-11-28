export const RESERVATION_RETENTION_DAYS = 14;

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRetentionCutoffDate(referenceDate: Date): string {
  if (Number.isNaN(referenceDate.getTime())) {
    throw new Error('La fecha de referencia para el mantenimiento no es válida.');
  }

  const cutoffDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - RESERVATION_RETENTION_DAYS,
  );
  return formatLocalDate(cutoffDate);
}
