import type { TripRepository } from '@/application/repositories/trip.repository';
import type { Trip } from '@/domain/entities/trip';

export class GetTrips {
  constructor(private readonly tripRepository: TripRepository) {}

  execute(): Promise<Trip[]> {
    return this.tripRepository.findAll();
  }
}
