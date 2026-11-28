import type { RoutePoint } from '@/domain/entities/route-point';
import type { RoutePointType } from '@/domain/enums/route-point-type';

export type RoutePointRow = {
  id: number;
  trip_id: number;
  name: string;
  reference: string;
  estimated_time: string;
  position: number;
  point_type: RoutePointType;
  created_at: string;
};

export function mapRoutePointRow(row: RoutePointRow): RoutePoint {
  return {
    id: row.id,
    tripId: row.trip_id,
    name: row.name,
    reference: row.reference,
    estimatedTime: row.estimated_time,
    position: row.position,
    pointType: row.point_type,
    createdAt: row.created_at,
  };
}
