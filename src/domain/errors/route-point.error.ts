export type RoutePointErrorCode =
  | 'INVALID_ROUTE_POINT_DATA'
  | 'ROUTE_POINT_NOT_FOUND'
  | 'INVALID_ROUTE_STRUCTURE'
  | 'ROUTE_EDIT_LOCKED'
  | 'ROUTE_POINT_IN_USE'
  | 'ROUTE_CHANGE_BREAKS_RESERVATION';

export class RoutePointError extends Error {
  constructor(
    public readonly code: RoutePointErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'RoutePointError';
  }
}

export class RoutePointNotFoundError extends RoutePointError {
  constructor(pointId: number) {
    super('ROUTE_POINT_NOT_FOUND', `No existe el punto de ruta con identificador ${pointId}.`);
    this.name = 'RoutePointNotFoundError';
  }
}
