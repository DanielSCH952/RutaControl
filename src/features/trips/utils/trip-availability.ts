import type { Reservation } from '@/domain/entities/reservation';
import type { Trip } from '@/domain/entities/trip';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { calculateAvailableSeats } from '@/domain/services/trip.service';

export type TripAvailability = {
  occupiedSeats: number;
  availableSeats: number;
};

export function getTripAvailability(
  trip: Pick<Trip, 'capacity'>,
  reservations: Reservation[],
): TripAvailability {
  const occupiedSeats = reservations.reduce(
    (total, reservation) =>
      reservation.status === RESERVATION_STATUS.CONFIRMED
        ? total + reservation.seatCount
        : total,
    0,
  );

  return {
    occupiedSeats,
    availableSeats: calculateAvailableSeats(trip.capacity, occupiedSeats),
  };
}

export function getTripActions(trip: Trip, occupiedSeats: number) {
  const isScheduled = trip.status === TRIP_STATUS.SCHEDULED;

  return {
    canEdit: isScheduled,
    canComplete: isScheduled,
    canCancel: isScheduled && occupiedSeats === 0,
  };
}
