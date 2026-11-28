import type { NewTrip, Trip } from '@/domain/entities/trip';

export interface TripRepository {
  create(trip: NewTrip): Promise<Trip>;
  findById(tripId: number): Promise<Trip | null>;
  findAll(): Promise<Trip[]>;
  save(trip: Trip): Promise<Trip>;
  getConfirmedSeatCount(tripId: number): Promise<number>;
}
