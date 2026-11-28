import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { RoutePoint } from '@/domain/entities/route-point';
import { getRequiredTrip } from '../trips/trip-use-case.helpers';

export class GetRoutePointsByTrip {
  constructor(
    private readonly routePointRepository: RoutePointRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async execute(tripId: number): Promise<RoutePoint[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    return this.routePointRepository.findByTripId(tripId);
  }
}
