import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { NewRoutePoint, RoutePoint, RoutePointInput } from '@/domain/entities/route-point';
import {
  assertRouteCanBeModified,
  validateRoutePoint,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import { getRequiredTrip, type Clock, systemClock } from '../trips/trip-use-case.helpers';

export class CreateRoute {
  constructor(
    private readonly routePointRepository: RoutePointRepository,
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number, inputs: RoutePointInput[]): Promise<RoutePoint[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    assertRouteCanBeModified(occupiedSeats);

    const createdAt = this.clock().toISOString();
    const points: NewRoutePoint[] = inputs.map((input, index) => ({
      ...validateRoutePoint(input),
      tripId,
      position: index + 1,
      createdAt,
    }));
    validateRoutePoints(points);
    return this.routePointRepository.saveRoute(tripId, points);
  }
}
