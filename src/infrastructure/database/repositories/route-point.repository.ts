import type { SQLiteDatabase } from 'expo-sqlite';

import type { RoutePointRepository } from '@/application/repositories/route-point.repository';
import type { NewRoutePoint, RoutePoint } from '@/domain/entities/route-point';
import { RoutePointError, RoutePointNotFoundError } from '@/domain/errors/route-point.error';
import { TripNotFoundError } from '@/domain/errors/trip.error';
import {
  assertRouteCanBeModified,
  assertRouteReferencesRemainValid,
  validateRoutePoint,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import {
  mapRoutePointRow,
  type RoutePointRow,
} from '@/infrastructure/database/mappers/route-point.mapper';
import { getConfirmedSeatCount } from './sqlite.helpers';

const ROUTE_POINT_COLUMNS = `
  id, trip_id, name, reference, estimated_time, position, point_type, created_at
`;

type ReservationReferenceRow = {
  boarding_point_id: number | null;
  dropoff_point_id: number | null;
};

async function findRoutePoints(
  database: SQLiteDatabase,
  tripId: number,
): Promise<RoutePoint[]> {
  const rows = await database.getAllAsync<RoutePointRow>(
    `SELECT ${ROUTE_POINT_COLUMNS}
     FROM route_points WHERE trip_id = ? ORDER BY position ASC;`,
    tripId,
  );
  return rows.map(mapRoutePointRow);
}

export class SQLiteRoutePointRepository implements RoutePointRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async findById(pointId: number): Promise<RoutePoint | null> {
    const row = await this.database.getFirstAsync<RoutePointRow>(
      `SELECT ${ROUTE_POINT_COLUMNS} FROM route_points WHERE id = ?;`,
      pointId,
    );
    return row ? mapRoutePointRow(row) : null;
  }

  findByTripId(tripId: number): Promise<RoutePoint[]> {
    return findRoutePoints(this.database, tripId);
  }

  async saveRoute(
    tripId: number,
    points: (RoutePoint | NewRoutePoint)[],
  ): Promise<RoutePoint[]> {
    const pointsToSave = points.map((point) => {
      if (point.tripId !== tripId) {
        throw new RoutePointError(
          'INVALID_ROUTE_POINT_DATA',
          'Todos los puntos deben pertenecer al viaje que se está editando.',
        );
      }
      return { ...point, ...validateRoutePoint(point) };
    });

    validateRoutePoints(pointsToSave);

    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const trip = await transaction.getFirstAsync<{ id: number }>(
        'SELECT id FROM trips WHERE id = ?;',
        tripId,
      );
      if (!trip) {
        throw new TripNotFoundError(tripId);
      }

      const currentPoints = await findRoutePoints(transaction, tripId);
      const currentById = new Map(currentPoints.map((point) => [point.id, point]));
      const occupiedSeats = await getConfirmedSeatCount(transaction, tripId);
      assertRouteCanBeModified(occupiedSeats);
      validateRoutePoints(pointsToSave);

      const references = await transaction.getAllAsync<ReservationReferenceRow>(
        `SELECT boarding_point_id, dropoff_point_id
         FROM reservations
         WHERE trip_id = ?
           AND (boarding_point_id IS NOT NULL OR dropoff_point_id IS NOT NULL);`,
        tripId,
      );
      assertRouteReferencesRemainValid(
        pointsToSave,
        references.map((reference) => ({
          boardingPointId: reference.boarding_point_id,
          dropoffPointId: reference.dropoff_point_id,
        })),
      );

      for (const point of pointsToSave) {
        if ('id' in point && !currentById.has(point.id)) {
          throw new RoutePointNotFoundError(point.id);
        }
      }

      if (currentPoints.length > 0) {
        await transaction.runAsync(
          'UPDATE route_points SET position = -position WHERE trip_id = ?;',
          tripId,
        );
      }

      const retainedIds = new Set(
        pointsToSave.filter((point) => 'id' in point).map((point) => point.id),
      );
      for (const point of currentPoints) {
        if (!retainedIds.has(point.id)) {
          await transaction.runAsync(
            'DELETE FROM route_points WHERE id = ? AND trip_id = ?;',
            point.id,
            tripId,
          );
        }
      }

      for (const point of pointsToSave) {
        if ('id' in point) {
          const result = await transaction.runAsync(
            `UPDATE route_points SET
              name = ?, reference = ?, estimated_time = ?, position = ?, point_type = ?
             WHERE id = ? AND trip_id = ?;`,
            point.name,
            point.reference,
            point.estimatedTime,
            point.position,
            point.pointType,
            point.id,
            tripId,
          );
          if (result.changes !== 1) {
            throw new RoutePointNotFoundError(point.id);
          }
        } else {
          await transaction.runAsync(
            `INSERT INTO route_points (
              trip_id, name, reference, estimated_time, position, point_type, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
            point.tripId,
            point.name,
            point.reference,
            point.estimatedTime,
            point.position,
            point.pointType,
            point.createdAt,
          );
        }
      }
    });

    return findRoutePoints(this.database, tripId);
  }
}

