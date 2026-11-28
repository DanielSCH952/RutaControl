import type { SQLiteDatabase } from 'expo-sqlite';

import type { TripRepository } from '@/application/repositories/trip.repository';
import type { NewTrip, Trip } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { TripNotFoundError } from '@/domain/errors/trip.error';
import {
  assertCapacityIsAvailable,
  assertTripCanBeCancelled,
  assertTripUpdateIsAllowed,
  validateTripDetails,
} from '@/domain/services/trip.service';
import { mapTripRow, type TripRow } from '@/infrastructure/database/mappers/trip.mapper';

const TRIP_COLUMNS = `
  id,
  origin,
  destination,
  travel_date,
  departure_time,
  price_per_person,
  capacity,
  contact_phone_1,
  contact_phone_2,
  notes,
  status,
  history_reservation_count,
  history_seat_count,
  history_snapshot_at,
  created_at,
  updated_at
`;

type OccupiedSeatsRow = {
  occupied_seats: number;
};

async function findTripById(database: SQLiteDatabase, tripId: number): Promise<Trip | null> {
  const row = await database.getFirstAsync<TripRow>(
    `SELECT ${TRIP_COLUMNS} FROM trips WHERE id = ?;`,
    tripId,
  );

  return row ? mapTripRow(row) : null;
}

async function getConfirmedSeatCount(
  database: SQLiteDatabase,
  tripId: number,
): Promise<number> {
  const row = await database.getFirstAsync<OccupiedSeatsRow>(
    `SELECT COALESCE(SUM(seat_count), 0) AS occupied_seats
     FROM reservations
     WHERE trip_id = ? AND status = 'CONFIRMED';`,
    tripId,
  );

  return row?.occupied_seats ?? 0;
}

export class SQLiteTripRepository implements TripRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async create(trip: NewTrip): Promise<Trip> {
    const details = validateTripDetails(trip);
    const tripToCreate: NewTrip = { ...trip, ...details };
    const result = await this.database.runAsync(
      `INSERT INTO trips (
        origin,
        destination,
        travel_date,
        departure_time,
        price_per_person,
        capacity,
        contact_phone_1,
        contact_phone_2,
        notes,
        status,
        history_reservation_count,
        history_seat_count,
        history_snapshot_at,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      tripToCreate.origin,
      tripToCreate.destination,
      tripToCreate.travelDate,
      tripToCreate.departureTime,
      tripToCreate.pricePerPerson,
      tripToCreate.capacity,
      tripToCreate.contactPhone1,
      tripToCreate.contactPhone2,
      tripToCreate.notes,
      tripToCreate.status,
      tripToCreate.historyReservationCount,
      tripToCreate.historySeatCount,
      tripToCreate.historySnapshotAt,
      tripToCreate.createdAt,
      tripToCreate.updatedAt,
    );

    return { ...tripToCreate, id: result.lastInsertRowId };
  }

  findById(tripId: number): Promise<Trip | null> {
    return findTripById(this.database, tripId);
  }

  async findAll(): Promise<Trip[]> {
    const rows = await this.database.getAllAsync<TripRow>(
      `SELECT ${TRIP_COLUMNS}
       FROM trips
       ORDER BY travel_date ASC, departure_time ASC, id ASC;`,
    );

    return rows.map(mapTripRow);
  }

  async save(trip: Trip): Promise<Trip> {
    const details = validateTripDetails(trip);
    const tripToSave: Trip = { ...trip, ...details };

    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const currentTrip = await findTripById(transaction, tripToSave.id);

      if (!currentTrip) {
        throw new TripNotFoundError(tripToSave.id);
      }

      const occupiedSeats = await getConfirmedSeatCount(transaction, tripToSave.id);

      assertTripUpdateIsAllowed(currentTrip, tripToSave, occupiedSeats);
      assertCapacityIsAvailable(tripToSave.capacity, occupiedSeats);

      if (tripToSave.status === TRIP_STATUS.CANCELLED) {
        assertTripCanBeCancelled(occupiedSeats);
      }

      const result = await transaction.runAsync(
        `UPDATE trips SET
          origin = ?,
          destination = ?,
          travel_date = ?,
          departure_time = ?,
          price_per_person = ?,
          capacity = ?,
          contact_phone_1 = ?,
          contact_phone_2 = ?,
          notes = ?,
          status = ?,
          updated_at = ?
        WHERE id = ?;`,
        tripToSave.origin,
        tripToSave.destination,
        tripToSave.travelDate,
        tripToSave.departureTime,
        tripToSave.pricePerPerson,
        tripToSave.capacity,
        tripToSave.contactPhone1,
        tripToSave.contactPhone2,
        tripToSave.notes,
        tripToSave.status,
        tripToSave.updatedAt,
        tripToSave.id,
      );

      if (result.changes !== 1) {
        throw new TripNotFoundError(tripToSave.id);
      }
    });

    return tripToSave;
  }

  getConfirmedSeatCount(tripId: number): Promise<number> {
    return getConfirmedSeatCount(this.database, tripId);
  }
}
