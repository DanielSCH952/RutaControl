import type { Reservation, ReservationInput } from '@/domain/entities/reservation';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import type { ReservationFormValues } from '@/features/reservations/validators/reservation-form.schema';
import {
  centsToPriceInput,
  priceInputToCents,
} from '@/features/trips/utils/trip-formatters';

export function createReservationFormDefaults(
  trip: Trip,
  routePoints: RoutePoint[],
): ReservationFormValues {
  const firstPoint = routePoints[0];
  const lastPoint = routePoints.at(-1);

  return {
    passengerName: '',
    passengerPhone: '',
    boardingMode: firstPoint ? 'official' : 'custom',
    boardingPointId: firstPoint ? String(firstPoint.id) : '',
    boardingCustom: '',
    dropoffMode: lastPoint ? 'official' : 'custom',
    dropoffPointId: lastPoint ? String(lastPoint.id) : '',
    dropoffCustom: '',
    boardingTime: firstPoint?.estimatedTime ?? trip.departureTime,
    seatCount: '1',
    price: centsToPriceInput(trip.pricePerPerson),
    notes: '',
    customLocationsConfirmed: false,
  };
}

export function toReservationInput(values: ReservationFormValues): ReservationInput {
  return {
    passengerName: values.passengerName,
    passengerPhone: values.passengerPhone || null,
    boardingPointId: values.boardingMode === 'official' ? Number(values.boardingPointId) : null,
    boardingCustom: values.boardingMode === 'custom' ? values.boardingCustom : null,
    dropoffPointId: values.dropoffMode === 'official' ? Number(values.dropoffPointId) : null,
    dropoffCustom: values.dropoffMode === 'custom' ? values.dropoffCustom : null,
    boardingTime: values.boardingTime,
    seatCount: Number(values.seatCount),
    pricePerPerson: priceInputToCents(values.price),
    notes: values.notes || null,
    customLocationsConfirmed: values.customLocationsConfirmed,
  };
}

export function reservationToFormValues(reservation: Reservation): ReservationFormValues {
  return {
    passengerName: reservation.passengerName,
    passengerPhone: reservation.passengerPhone ?? '',
    boardingMode: reservation.boardingPointId !== null ? 'official' : 'custom',
    boardingPointId:
      reservation.boardingPointId !== null ? String(reservation.boardingPointId) : '',
    boardingCustom: reservation.boardingCustom ?? '',
    dropoffMode: reservation.dropoffPointId !== null ? 'official' : 'custom',
    dropoffPointId:
      reservation.dropoffPointId !== null ? String(reservation.dropoffPointId) : '',
    dropoffCustom: reservation.dropoffCustom ?? '',
    boardingTime: reservation.boardingTime,
    seatCount: String(reservation.seatCount),
    price: centsToPriceInput(reservation.pricePerPerson),
    notes: reservation.notes ?? '',
    customLocationsConfirmed: false,
  };
}