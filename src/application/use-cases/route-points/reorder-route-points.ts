import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { RoutePoint } from '@/domain/entities/route-point';
import { RoutePointError } from '@/domain/errors/route-point.error';
import {
  assertRouteCanBeModified,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import { getRequiredTrip } from '../trips/trip-use-case.helpers';

export class ReorderRoutePoints {
  constructor(
    private readonly routePointRepository: RoutePointRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async execute(tripId: number, orderedPointIds: number[]): Promise<RoutePoint[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    assertRouteCanBeModified(occupiedSeats);

    const currentPoints = await this.routePointRepository.findByTripId(tripId);
    const currentById = new Map(currentPoints.map((point) => [point.id, point]));
    const hasSamePoints =
      orderedPointIds.length === currentPoints.length &&
      new Set(orderedPointIds).size === currentPoints.length &&
      orderedPointIds.every((pointId) => currentById.has(pointId));
    if (!hasSamePoints) {
      throw new RoutePointError(
        'INVALID_ROUTE_STRUCTURE',
        'El orden debe incluir una sola vez cada punto del mismo viaje.',
      );
    }

    const points = orderedPointIds.map((pointId, index) => ({
      ...(currentById.get(pointId) as RoutePoint),
      position: index + 1,
    }));
    validateRoutePoints(points);
    return this.routePointRepository.saveRoute(tripId, points);
  }
}
