import type { TripStatus } from '../enums/trip-status';

export type TripDetailsInput = {
  origin: string;
  destination: string;
  travelDate: string;
  departureTime: string;
  pricePerPerson: number;
  capacity: number;
  contactPhone1?: string | null;
  contactPhone2?: string | null;
  notes?: string | null;
};

export type TripDetails = {
  origin: string;
  destination: string;
  travelDate: string;
  departureTime: string;
  pricePerPerson: number;
  capacity: number;
  contactPhone1: string | null;
  contactPhone2: string | null;
  notes: string | null;
};

export type Trip = TripDetails & {
  id: number;
  status: TripStatus;
  historyReservationCount: number;
  historySeatCount: number;
  historySnapshotAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NewTrip = Omit<Trip, 'id'>;
