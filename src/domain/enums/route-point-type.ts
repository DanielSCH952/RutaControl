export const ROUTE_POINT_TYPE = {
  ORIGIN: 'ORIGIN',
  INTERMEDIATE: 'INTERMEDIATE',
  DESTINATION: 'DESTINATION',
} as const;

export type RoutePointType = (typeof ROUTE_POINT_TYPE)[keyof typeof ROUTE_POINT_TYPE];
