import type { Reservation, ReservationDetails, ReservationInput } from '../entities/reservation';
import type { RoutePoint } from '../entities/route-point';
import type { Trip } from '../entities/trip';
import { RESERVATION_STATUS } from '../enums/reservation-status';
import { TRIP_STATUS } from '../enums/trip-status';
import { ReservationCapacityError, ReservationError } from '../errors/reservation.error';
import { calculateAvailableSeats, validateCapacity } from './trip.service';

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function normalizeOptionalText(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function normalizeLocation(
  pointId: number | null | undefined,
  custom: string | null | undefined,
  fieldName: string,
): { pointId: number | null; custom: string | null } {
  const normalizedCustom = normalizeOptionalText(custom);
  const hasPoint = pointId !== null && pointId !== undefined;

  if (hasPoint === (normalizedCustom !== null)) {
    throw new ReservationError(
      'INVALID_RESERVATION_DATA',
      `${fieldName} debe ser un punto oficial o una ubicación personalizada, pero no ambos.`,
    );
  }

  if (hasPoint && (!Number.isSafeInteger(pointId) || (pointId as number) <= 0)) {
    throw new ReservationError(
      'INVALID_RESERVATION_DATA',
      `${fieldName} tiene un identificador de punto oficial inválido.`,
    );
  }

  return { pointId: hasPoint ? (pointId as number) : null, custom: normalizedCustom };
}

export function validateReservationDetails(
  input: ReservationInput,
  defaultPrice: number,
): ReservationDetails {
  const passengerName = input.passengerName.trim();

  if (!passengerName) {
    throw new ReservationError('INVALID_RESERVATION_DATA', 'El nombre del pasajero es obligatorio.');
  }

  if (!TIME_PATTERN.test(input.boardingTime)) {
    throw new ReservationError(
      'INVALID_RESERVATION_DATA',
      'La hora de abordaje debe tener el formato HH:mm de 24 horas.',
    );
  }

  if (!Number.isSafeInteger(input.seatCount) || input.seatCount <= 0) {
    throw new ReservationError(
      'INVALID_RESERVATION_DATA',
      'La cantidad de asientos debe ser un número entero mayor que cero.',
    );
  }

  const pricePerPerson = input.pricePerPerson ?? defaultPrice;
  if (!Number.isSafeInteger(pricePerPerson) || pricePerPerson < 0) {
    throw new ReservationError(
      'INVALID_RESERVATION_DATA',
      'El precio por persona debe ser un entero no negativo expresado en centavos.',
    );
  }

  const hasCustomLocation = Boolean(
    normalizeOptionalText(input.boardingCustom) || normalizeOptionalText(input.dropoffCustom),
  );
  if (hasCustomLocation && !input.customLocationsConfirmed) {
    throw new ReservationError(
      'CUSTOM_LOCATIONS_NOT_CONFIRMED',
      'La administradora debe confirmar que las ubicaciones personalizadas son viables.',
    );
  }

  const boarding = normalizeLocation(
    input.boardingPointId,
    input.boardingCustom,
    'El lugar de ascenso',
  );
  const dropoff = normalizeLocation(
    input.dropoffPointId,
    input.dropoffCustom,
    'El lugar de descenso',
  );

  return {
    passengerName,
    passengerPhone: normalizeOptionalText(input.passengerPhone),
    boardingPointId: boarding.pointId,
    boardingCustom: boarding.custom,
    dropoffPointId: dropoff.pointId,
    dropoffCustom: dropoff.custom,
    boardingTime: input.boardingTime,
    seatCount: input.seatCount,
    pricePerPerson,
    notes: normalizeOptionalText(input.notes),
  };
}

export function assertReservationLocationsAreValid(
  reservation: ReservationDetails,
  tripId: number,
  routePoints: RoutePoint[],
): void {
  const boardingPoint = reservation.boardingPointId
    ? routePoints.find((point) => point.id === reservation.boardingPointId && point.tripId === tripId)
    : null;
  const dropoffPoint = reservation.dropoffPointId
    ? routePoints.find((point) => point.id === reservation.dropoffPointId && point.tripId === tripId)
    : null;

  if (
    (reservation.boardingPointId !== null && !boardingPoint) ||
    (reservation.dropoffPointId !== null && !dropoffPoint)
  ) {
    throw new ReservationError(
      'INVALID_RESERVATION_ROUTE',
      'Los puntos oficiales de ascenso y descenso deben pertenecer al viaje de la reservación.',
    );
  }
  if (boardingPoint && dropoffPoint && boardingPoint.position >= dropoffPoint.position) {
    throw new ReservationError(
      'INVALID_RESERVATION_ROUTE',
      'El punto oficial de ascenso debe ser anterior al punto oficial de descenso.',
    );
  }
}

export function assertTripCanReceiveReservation(trip: Pick<Trip, 'status'>): void {
  if (trip.status === TRIP_STATUS.CANCELLED) {
    throw new ReservationError(
      'RESERVATION_TRIP_UNAVAILABLE',
      'Un viaje cancelado no puede recibir nuevas reservaciones.',
    );
  }
}

export function assertReservationCapacity(
  capacity: number,
  occupiedSeats: number,
  requestedSeats: number,
  replacedSeatCount = 0,
): void {
  validateCapacity(capacity);
  const availableSeats = Math.max(
    0,
    calculateAvailableSeats(capacity, occupiedSeats - replacedSeatCount),
  );

  if (requestedSeats > availableSeats) {
    throw new ReservationCapacityError(requestedSeats, availableSeats);
  }
}

export function assertReservationCanBeUpdated(reservation: Reservation): void {
  if (reservation.status !== RESERVATION_STATUS.CONFIRMED) {
    throw new ReservationError(
      'RESERVATION_EDIT_LOCKED',
      'Una reservación cancelada no puede editarse ni volver a ocupar asientos.',
    );
  }
}

export function assertReservationCanBeCancelled(reservation: Reservation): void {
  assertReservationCanBeUpdated(reservation);
}

export function assertReservationCanBeDeleted(reservation: Reservation): void {
  if (reservation.status !== RESERVATION_STATUS.CANCELLED) {
    throw new ReservationError(
      'RESERVATION_DELETE_BLOCKED',
      'Solo se puede eliminar definitivamente una reservación cancelada.',
    );
  }
}

export function assertReservationTripHasNotChanged(
  current: Reservation,
  updated: Reservation,
): void {
  if (current.tripId !== updated.tripId) {
    throw new ReservationError(
      'RESERVATION_TRIP_CHANGE_BLOCKED',
      'No está permitido cambiar una reservación de viaje.',
    );
  }
}
