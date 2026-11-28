import type { Trip, TripDetails, TripDetailsInput } from '../entities/trip';
import { TripCapacityError, TripError } from '../errors/trip.error';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function normalizeRequiredText(value: string, fieldName: string): string {
  const normalized = value.trim();

  if (!normalized) {
    throw new TripError('INVALID_TRIP_DATA', `${fieldName} es obligatorio.`);
  }

  return normalized;
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateCapacity(capacity: number): void {
  if (!Number.isSafeInteger(capacity) || capacity <= 0) {
    throw new TripError(
      'INVALID_TRIP_DATA',
      'La capacidad debe ser un número entero mayor que cero.',
    );
  }
}

export function validateTripDetails(input: TripDetailsInput): TripDetails {
  if (!isValidDate(input.travelDate)) {
    throw new TripError(
      'INVALID_TRIP_DATA',
      'La fecha del viaje debe tener el formato YYYY-MM-DD y ser válida.',
    );
  }

  if (!TIME_PATTERN.test(input.departureTime)) {
    throw new TripError(
      'INVALID_TRIP_DATA',
      'La hora de salida debe tener el formato HH:mm de 24 horas.',
    );
  }

  if (!Number.isSafeInteger(input.pricePerPerson) || input.pricePerPerson < 0) {
    throw new TripError(
      'INVALID_TRIP_DATA',
      'El precio por persona debe ser un entero no negativo expresado en centavos.',
    );
  }

  validateCapacity(input.capacity);

  return {
    origin: normalizeRequiredText(input.origin, 'El origen'),
    destination: normalizeRequiredText(input.destination, 'El destino'),
    travelDate: input.travelDate,
    departureTime: input.departureTime,
    pricePerPerson: input.pricePerPerson,
    capacity: input.capacity,
    contactPhone1: normalizeOptionalText(input.contactPhone1),
    contactPhone2: normalizeOptionalText(input.contactPhone2),
    notes: normalizeOptionalText(input.notes),
  };
}

export function calculateAvailableSeats(capacity: number, occupiedSeats: number): number {
  return capacity - occupiedSeats;
}

export function assertCapacityIsAvailable(capacity: number, occupiedSeats: number): void {
  validateCapacity(capacity);

  if (calculateAvailableSeats(capacity, occupiedSeats) < 0) {
    throw new TripCapacityError(occupiedSeats, capacity);
  }
}

export function assertTripCanBeCancelled(occupiedSeats: number): void {
  if (occupiedSeats > 0) {
    throw new TripError(
      'TRIP_CANCELLATION_BLOCKED',
      'El viaje tiene reservaciones confirmadas. Deben cancelarse antes de cancelar el viaje.',
    );
  }
}

export function assertTripUpdateIsAllowed(
  currentTrip: Trip,
  updatedTrip: Trip,
  occupiedSeats: number,
): void {
  if (occupiedSeats === 0) {
    return;
  }

  const hasLockedChanges =
    currentTrip.travelDate !== updatedTrip.travelDate ||
    currentTrip.departureTime !== updatedTrip.departureTime ||
    currentTrip.origin !== updatedTrip.origin ||
    currentTrip.destination !== updatedTrip.destination ||
    currentTrip.pricePerPerson !== updatedTrip.pricePerPerson;

  if (hasLockedChanges) {
    throw new TripError(
      'TRIP_EDIT_LOCKED',
      'La fecha, hora, origen, destino y precio no pueden modificarse con reservaciones confirmadas.',
    );
  }
}
