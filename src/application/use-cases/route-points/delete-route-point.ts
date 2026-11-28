import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { RoutePoint } from '@/domain/entities/route-point';
import { RoutePointNotFoundError } from '@/domain/errors/route-point.error';
import {
  assertRouteCanBeModified,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import { getRequiredTrip } from '../trips/trip-use-case.helpers';

export class DeleteRoutePoint {
  constructor(
    private readonly routePointRepository: RoutePointRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async execute(tripId: number, pointId: number): Promise<RoutePoint[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    assertRouteCanBeModified(occupiedSeats);

    const currentPoints = await this.routePointRepository.findByTripId(tripId);
    if (!currentPoints.some((point) => point.id === pointId)) {
      throw new RoutePointNotFoundError(pointId);
    }

    const points = currentPoints
      .filter((point) => point.id !== pointId)
      .map((point, index) => ({ ...point, position: index + 1 }));
    validateRoutePoints(points);
    return this.routePointRepository.saveRoute(tripId, points);
  }
}
