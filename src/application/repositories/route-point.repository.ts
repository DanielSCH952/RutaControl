import type { NewRoutePoint, RoutePoint } from '@/domain/entities/route-point';

export interface RoutePointRepository {
  findById(pointId: number): Promise<RoutePoint | null>;
  findByTripId(tripId: number): Promise<RoutePoint[]>;
  saveRoute(tripId: number, points: (RoutePoint | NewRoutePoint)[]): Promise<RoutePoint[]>;
}
