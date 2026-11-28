import type { NewRoutePoint, RoutePoint, RoutePointInput } from '../entities/route-point';
import { ROUTE_POINT_TYPE } from '../enums/route-point-type';
import { RoutePointError } from '../errors/route-point.error';

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export type ReservationRouteReference = {
  boardingPointId: number | null;
  dropoffPointId: number | null;
};

function normalizeRequiredText(value: string, fieldName: string): string {
  const normalized = value.trim();

  if (!normalized) {
    throw new RoutePointError('INVALID_ROUTE_POINT_DATA', `${fieldName} es obligatorio.`);
  }

  return normalized;
}

export function validateRoutePoint(input: RoutePointInput): RoutePointInput {
  if (!TIME_PATTERN.test(input.estimatedTime)) {
    throw new RoutePointError(
      'INVALID_ROUTE_POINT_DATA',
      'La hora estimada debe tener el formato HH:mm de 24 horas.',
    );
  }

  return {
    name: normalizeRequiredText(input.name, 'El nombre del punto'),
    reference: normalizeRequiredText(input.reference, 'La referencia del punto'),
    estimatedTime: input.estimatedTime,
    pointType: input.pointType,
  };
}

export function validateRoutePoints(points: (RoutePoint | NewRoutePoint)[]): void {
  if (points.length === 0) {
    throw new RoutePointError(
      'INVALID_ROUTE_STRUCTURE',
      'La ruta debe tener exactamente un origen y un destino.',
    );
  }

  let originCount = 0;
  let destinationCount = 0;
  let previousTime: string | null = null;

  points.forEach((point, index) => {
    validateRoutePoint(point);

    if (point.position !== index + 1) {
      throw new RoutePointError(
        'INVALID_ROUTE_STRUCTURE',
        'Las posiciones de la ruta deben ser enteros consecutivos desde 1.',
      );
    }

    if (previousTime && point.estimatedTime < previousTime) {
      throw new RoutePointError(
        'INVALID_ROUTE_STRUCTURE',
        'Los horarios estimados deben respetar el orden de la ruta.',
      );
    }

    if (point.pointType === ROUTE_POINT_TYPE.ORIGIN) {
      originCount += 1;
      if (index !== 0) {
        throw new RoutePointError('INVALID_ROUTE_STRUCTURE', 'El origen debe ser el primer punto.');
      }
    } else if (point.pointType === ROUTE_POINT_TYPE.DESTINATION) {
      destinationCount += 1;
      if (index !== points.length - 1 || index === 0) {
        throw new RoutePointError('INVALID_ROUTE_STRUCTURE', 'El destino debe ser el último punto.');
      }
    } else if (index === 0) {
      throw new RoutePointError('INVALID_ROUTE_STRUCTURE', 'El primer punto debe ser el origen.');
    }

    previousTime = point.estimatedTime;
  });

  if (originCount !== 1 || destinationCount !== 1) {
    throw new RoutePointError(
      'INVALID_ROUTE_STRUCTURE',
      'La ruta debe tener exactamente un origen y un destino.',
    );
  }
}

export function assertRouteCanBeModified(occupiedSeats: number): void {
  if (occupiedSeats > 0) {
    throw new RoutePointError(
      'ROUTE_EDIT_LOCKED',
      'La ruta no puede modificarse mientras el viaje tenga reservaciones confirmadas.',
    );
  }
}

export function assertRouteReferencesRemainValid(
  points: (RoutePoint | NewRoutePoint)[],
  references: ReservationRouteReference[],
): void {
  const positions = new Map<number, number>();

  for (const point of points) {
    if ('id' in point) {
      positions.set(point.id, point.position);
    }
  }

  for (const reference of references) {
    const boardingPosition = reference.boardingPointId
      ? positions.get(reference.boardingPointId)
      : undefined;
    const dropoffPosition = reference.dropoffPointId
      ? positions.get(reference.dropoffPointId)
      : undefined;

    if (
      (reference.boardingPointId !== null && boardingPosition === undefined) ||
      (reference.dropoffPointId !== null && dropoffPosition === undefined)
    ) {
      throw new RoutePointError(
        'ROUTE_POINT_IN_USE',
        'No se puede eliminar un punto utilizado por una reservación.',
      );
    }

    if (
      boardingPosition !== undefined &&
      dropoffPosition !== undefined &&
      boardingPosition >= dropoffPosition
    ) {
      throw new RoutePointError(
        'ROUTE_CHANGE_BREAKS_RESERVATION',
        'El nuevo orden invertiría el ascenso y descenso de una reservación existente.',
      );
    }
  }
}
