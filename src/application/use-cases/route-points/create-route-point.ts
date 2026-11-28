import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { TripRepository } from '@/application/repositories/trip.repository';
import type { NewRoutePoint, RoutePoint, RoutePointInput } from '@/domain/entities/route-point';
import { ROUTE_POINT_TYPE } from '@/domain/enums/route-point-type';
import {
  assertRouteCanBeModified,
  validateRoutePoint,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import { getRequiredTrip, type Clock, systemClock } from '../trips/trip-use-case.helpers';

export class CreateRoutePoint {
  constructor(
    private readonly routePointRepository: RoutePointRepository,
    private readonly tripRepository: TripRepository,
    private readonly clock: Clock = systemClock,
  ) {}

  async execute(tripId: number, input: RoutePointInput): Promise<RoutePoint[]> {
    await getRequiredTrip(this.tripRepository, tripId);
    const occupiedSeats = await this.tripRepository.getConfirmedSeatCount(tripId);
    assertRouteCanBeModified(occupiedSeats);

    const currentPoints = await this.routePointRepository.findByTripId(tripId);
    const details = validateRoutePoint(input);
    const lastPoint = currentPoints[currentPoints.length - 1];
    const insertBeforeDestination =
      details.pointType === ROUTE_POINT_TYPE.INTERMEDIATE &&
      lastPoint?.pointType === ROUTE_POINT_TYPE.DESTINATION;
    const position = insertBeforeDestination ? lastPoint.position : currentPoints.length + 1;
    const points: (RoutePoint | NewRoutePoint)[] = currentPoints.map((point) => ({
      ...point,
      position: point.position >= position ? point.position + 1 : point.position,
    }));
    points.push({
      ...details,
      tripId,
      position,
      createdAt: this.clock().toISOString(),
    });
    points.sort((first, second) => first.position - second.position);
    validateRoutePoints(points);

    return this.routePointRepository.saveRoute(tripId, points);
  }
}
