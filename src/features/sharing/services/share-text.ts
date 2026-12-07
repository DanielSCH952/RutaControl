import type { Reservation } from '@/domain/entities/reservation';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { getReservationLocation } from '@/features/reservations/utils/reservation-formatters';
import { formatMoney, formatTravelDate } from '@/features/trips/utils/trip-formatters';

type TripShareContext = {
  trip: Trip;
  routePoints: RoutePoint[];
};

export type ReservationShareInput = TripShareContext & {
  reservation: Reservation;
};

export type TripListShareInput = TripShareContext & {
  reservations: Reservation[];
};

export function buildReservationShareText({
  trip,
  reservation,
  routePoints,
}: ReservationShareInput): string {
  const boardingPlace = getReservationLocation(
    reservation.boardingPointId,
    reservation.boardingCustom,
    routePoints,
  );
  const dropoffPlace = getReservationLocation(
    reservation.dropoffPointId,
    reservation.dropoffCustom,
    routePoints,
  );

  return [
    'Detalle de tu reservación',
    '',
    `Viaje: ${trip.origin} → ${trip.destination}`,
    `Fecha: ${formatTravelDate(trip.travelDate)}`,
    `Pasajero: ${reservation.passengerName}`,
    `Asientos: ${reservation.seatCount}`,
    `Hora de abordaje: ${reservation.boardingTime} h`,
    `Lugar de ascenso: ${boardingPlace}`,
    `Lugar de descenso: ${dropoffPlace}`,
    `Precio por persona: ${formatMoney(reservation.pricePerPerson)}`,
    `Total: ${formatMoney(reservation.pricePerPerson * reservation.seatCount)}`,
  ].join('\n');
}

export function buildTripShareText({
  trip,
  reservations,
  routePoints,
}: TripListShareInput): string | null {
  const confirmedReservations = reservations.filter(
    (reservation) => reservation.status === RESERVATION_STATUS.CONFIRMED,
  );

  if (confirmedReservations.length === 0) {
    return null;
  }

  const totalSeats = confirmedReservations.reduce(
    (total, reservation) => total + reservation.seatCount,
    0,
  );

  const passengerBlocks = confirmedReservations.map((reservation, index) => {
    const boardingPlace = getReservationLocation(
      reservation.boardingPointId,
      reservation.boardingCustom,
      routePoints,
    );
    const dropoffPlace = getReservationLocation(
      reservation.dropoffPointId,
      reservation.dropoffCustom,
      routePoints,
    );

    return [
      `${index + 1}. ${reservation.passengerName}`,
      `   Asientos: ${reservation.seatCount}`,
      `   Abordaje: ${reservation.boardingTime} h — ${boardingPlace}`,
      `   Descenso: ${dropoffPlace}`,
      `   Total: ${formatMoney(reservation.pricePerPerson * reservation.seatCount)}`,
    ].join('\n');
  });

  return [
    `Lista de pasajeros: ${trip.origin} → ${trip.destination}`,
    `Fecha: ${formatTravelDate(trip.travelDate)}`,
    `Salida: ${trip.departureTime} h`,
    `Precio por persona: ${formatMoney(trip.pricePerPerson)}`,
    `Reservaciones confirmadas: ${confirmedReservations.length} (${totalSeats} asientos)`,
    '',
    passengerBlocks.join('\n\n'),
  ].join('\n');
}
