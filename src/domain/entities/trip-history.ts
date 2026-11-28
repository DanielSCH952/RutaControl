import type { TripStatus } from '../enums/trip-status';

export type TripHistorySummary = {
  tripId: number;
  status: TripStatus;
  travelDate: string;
  origin: string;
  destination: string;
  pricePerPerson: number;
  capacity: number;
  confirmedReservationCount: number;
  confirmedSeatCount: number;
  snapshotAt: string | null;
};
