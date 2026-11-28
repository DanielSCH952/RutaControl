import type { RoutePointType } from '../enums/route-point-type';

export type RoutePointInput = {
  name: string;
  reference: string;
  estimatedTime: string;
  pointType: RoutePointType;
};

export type RoutePoint = RoutePointInput & {
  id: number;
  tripId: number;
  position: number;
  createdAt: string;
};

export type NewRoutePoint = Omit<RoutePoint, 'id'>;
