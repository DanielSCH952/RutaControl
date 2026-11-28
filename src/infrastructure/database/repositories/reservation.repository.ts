import type { SQLiteDatabase } from 'expo-sqlite';

import type { ReservationRepository } from '@/application/repositories/reservation.repository';
import type {
  NewReservation,
  Reservation,
  ReservationInput,
} from '@/domain/entities/reservation';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import type { TripStatus } from '@/domain/enums/trip-status';
import { ReservationNotFoundError } from '@/domain/errors/reservation.error';
import { TripNotFoundError } from '@/domain/errors/trip.error';
import {
  assertReservationCanBeCancelled,
  assertReservationCanBeDeleted,
  assertReservationCanBeUpdated,
  assertReservationCapacity,
  assertReservationLocationsAreValid,
  assertReservationTripHasNotChanged,
  assertTripCanReceiveReservation,
  validateReservationDetails,
} from '@/domain/services/reservation.service';
import {
  mapReservationRow,
  type ReservationRow,
} from '@/infrastructure/database/mappers/reservation.mapper';
import {
  mapRoutePointRow,
  type RoutePointRow,
} from '@/infrastructure/database/mappers/route-point.mapper';
import { getConfirmedSeatCount } from './sqlite.helpers';

const RESERVATION_COLUMNS = `
  id, trip_id, passenger_name, passenger_phone,
  boarding_point_id, boarding_custom, dropoff_point_id, dropoff_custom,
  boarding_time, seat_count, price_per_person, status, notes, created_at, updated_at
`;

type ReservationTripRow = {
  id: number;
  capacity: number;
  price_per_person: number;
  status: TripStatus;
};

async function findReservationById(
  database: SQLiteDatabase,
  reservationId: number,
): Promise<Reservation | null> {
  const row = await database.getFirstAsync<ReservationRow>(
    `SELECT ${RESERVATION_COLUMNS} FROM reservations WHERE id = ?;`,
    reservationId,
  );
  return row ? mapReservationRow(row) : null;
}

async function getTripForReservation(
  database: SQLiteDatabase,
  tripId: number,
): Promise<Pick<Trip, 'id' | 'capacity' | 'pricePerPerson' | 'status'>> {
  const row = await database.getFirstAsync<ReservationTripRow>(
    'SELECT id, capacity, price_per_person, status FROM trips WHERE id = ?;',
    tripId,
  );
  if (!row) {
    throw new TripNotFoundError(tripId);
  }
  return {
    id: row.id,
    capacity: row.capacity,
    pricePerPerson: row.price_per_person,
    status: row.status,
  };
}

async function getRoutePoints(
  database: SQLiteDatabase,
  tripId: number,
): Promise<RoutePoint[]> {
  const rows = await database.getAllAsync<RoutePointRow>(
    `SELECT id, trip_id, name, reference, estimated_time, position, point_type, created_at
     FROM route_points WHERE trip_id = ? ORDER BY position ASC;`,
    tripId,
  );
  return rows.map(mapRoutePointRow);
}

function revalidateDetails<T extends NewReservation | Reservation>(reservation: T): T {
  const input: ReservationInput = {
    ...reservation,
    customLocationsConfirmed: true,
  };
  return {
    ...reservation,
    ...validateReservationDetails(input, reservation.pricePerPerson),
  };
}


export class SQLiteReservationRepository implements ReservationRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async create(reservation: NewReservation): Promise<Reservation> {
    const reservationToCreate = revalidateDetails({
      ...reservation,
      status: RESERVATION_STATUS.CONFIRMED,
    });
    let createdReservation: Reservation | null = null;

    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const trip = await getTripForReservation(transaction, reservationToCreate.tripId);
      assertTripCanReceiveReservation(trip);
      const routePoints = await getRoutePoints(transaction, reservationToCreate.tripId);
      assertReservationLocationsAreValid(
        reservationToCreate,
        reservationToCreate.tripId,
        routePoints,
      );
      const occupiedSeats = await getConfirmedSeatCount(transaction, reservationToCreate.tripId);
      assertReservationCapacity(trip.capacity, occupiedSeats, reservationToCreate.seatCount);

      const result = await transaction.runAsync(
        `INSERT INTO reservations (
          trip_id, passenger_name, passenger_phone,
          boarding_point_id, boarding_custom, dropoff_point_id, dropoff_custom,
          boarding_time, seat_count, price_per_person, status, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        reservationToCreate.tripId,
        reservationToCreate.passengerName,
        reservationToCreate.passengerPhone,
        reservationToCreate.boardingPointId,
        reservationToCreate.boardingCustom,
        reservationToCreate.dropoffPointId,
        reservationToCreate.dropoffCustom,
        reservationToCreate.boardingTime,
        reservationToCreate.seatCount,
        reservationToCreate.pricePerPerson,
        RESERVATION_STATUS.CONFIRMED,
        reservationToCreate.notes,
        reservationToCreate.createdAt,
        reservationToCreate.updatedAt,
      );
      createdReservation = { ...reservationToCreate, id: result.lastInsertRowId };
    });

    if (!createdReservation) {
      throw new Error('No se pudo crear la reservación.');
    }
    return createdReservation;
  }

  findById(reservationId: number): Promise<Reservation | null> {
    return findReservationById(this.database, reservationId);
  }

  async findByTripId(tripId: number): Promise<Reservation[]> {
    const rows = await this.database.getAllAsync<ReservationRow>(
      `SELECT ${RESERVATION_COLUMNS}
       FROM reservations WHERE trip_id = ? ORDER BY boarding_time ASC, id ASC;`,
      tripId,
    );
    return rows.map(mapReservationRow);
  }

  async save(reservation: Reservation): Promise<Reservation> {
    const reservationToSave = revalidateDetails(reservation);

    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const current = await findReservationById(transaction, reservationToSave.id);
      if (!current) {
        throw new ReservationNotFoundError(reservationToSave.id);
      }

      assertReservationTripHasNotChanged(current, reservationToSave);
      if (reservationToSave.status === RESERVATION_STATUS.CONFIRMED) {
        assertReservationCanBeUpdated(current);
      } else {
        assertReservationCanBeCancelled(current);
      }

      const trip = await getTripForReservation(transaction, reservationToSave.tripId);
      const routePoints = await getRoutePoints(transaction, reservationToSave.tripId);
      assertReservationLocationsAreValid(
        reservationToSave,
        reservationToSave.tripId,
        routePoints,
      );

      if (reservationToSave.status === RESERVATION_STATUS.CONFIRMED) {
        const occupiedSeats = await getConfirmedSeatCount(transaction, reservationToSave.tripId);
        assertReservationCapacity(
          trip.capacity,
          occupiedSeats,
          reservationToSave.seatCount,
          current.seatCount,
        );
      }

      const result = await transaction.runAsync(
        `UPDATE reservations SET
          passenger_name = ?, passenger_phone = ?,
          boarding_point_id = ?, boarding_custom = ?,
          dropoff_point_id = ?, dropoff_custom = ?,
          boarding_time = ?, seat_count = ?, price_per_person = ?,
          status = ?, notes = ?, updated_at = ?
         WHERE id = ?;`,
        reservationToSave.passengerName,
        reservationToSave.passengerPhone,
        reservationToSave.boardingPointId,
        reservationToSave.boardingCustom,
        reservationToSave.dropoffPointId,
        reservationToSave.dropoffCustom,
        reservationToSave.boardingTime,
        reservationToSave.seatCount,
        reservationToSave.pricePerPerson,
        reservationToSave.status,
        reservationToSave.notes,
        reservationToSave.updatedAt,
        reservationToSave.id,
      );
      if (result.changes !== 1) {
        throw new ReservationNotFoundError(reservationToSave.id);
      }
    });

    return reservationToSave;
  }

  async delete(reservationId: number): Promise<void> {
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const current = await findReservationById(transaction, reservationId);
      if (!current) {
        throw new ReservationNotFoundError(reservationId);
      }
      assertReservationCanBeDeleted(current);

      const result = await transaction.runAsync(
        'DELETE FROM reservations WHERE id = ?;',
        reservationId,
      );
      if (result.changes !== 1) {
        throw new ReservationNotFoundError(reservationId);
      }
    });
  }
}

