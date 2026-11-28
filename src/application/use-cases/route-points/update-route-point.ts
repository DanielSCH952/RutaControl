import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { RoutePoint, RoutePointInput } from '@/domain/entities/route-point';
import { RoutePointNotFoundError } from '@/domain/errors/route-point.error';
import {
  assertRouteCanBeModified,
  validateRoutePoint,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import { getRequiredTrip } from '../trips/trip-use-case.helpers';

export class UpdateRoutePoint {
  constructor(
    private readonly routePointRepository: RoutePointRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async execute(tripId: number, pointId: number, input: RoutePointInput): Promise<RoutePoint[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    assertRouteCanBeModified(occupiedSeats);

    const currentPoints = await this.routePointRepository.findByTripId(tripId);
    const currentPoint = currentPoints.find((point) => point.id === pointId);
    if (!currentPoint) {
      throw new RoutePointNotFoundError(pointId);
    }

    const points = currentPoints.map((point) =>
      point.id === pointId ? { ...point, ...validateRoutePoint(input) } : point,
    );
    validateRoutePoints(points);
    return this.routePointRepository.saveRoute(tripId, points);
  }
}
