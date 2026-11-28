import type { ReservationStatus } from '../enums/reservation-status';

export type ReservationInput = {
  passengerName: string;
  passengerPhone?: string | null;
  boardingPointId?: number | null;
  boardingCustom?: string | null;
  dropoffPointId?: number | null;
  dropoffCustom?: string | null;
  boardingTime: string;
  seatCount: number;
  pricePerPerson?: number;
  notes?: string | null;
  customLocationsConfirmed: boolean;
};

export type ReservationDetails = Omit<ReservationInput, 'customLocationsConfirmed'> & {
  passengerPhone: string | null;
  boardingPointId: number | null;
  boardingCustom: string | null;
  dropoffPointId: number | null;
  dropoffCustom: string | null;
  pricePerPerson: number;
  notes: string | null;
};

export type Reservation = ReservationDetails & {
  id: number;
  tripId: number;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
};

export type NewReservation = Omit<Reservation, 'id'>;
