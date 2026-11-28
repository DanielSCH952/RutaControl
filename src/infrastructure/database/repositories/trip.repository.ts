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
import { getConfirmedReservationSummary, getConfirmedSeatCount } from './sqlite.helpers';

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

async function findTripById(database: SQLiteDatabase, tripId: number): Promise<Trip | null> {
  const row = await database.getFirstAsync<TripRow>(
    `SELECT ${TRIP_COLUMNS} FROM trips WHERE id = ?;`,
    tripId,
  );

  return row ? mapTripRow(row) : null;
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
    let savedTrip = tripToSave;

    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      const currentTrip = await findTripById(transaction, tripToSave.id);

      if (!currentTrip) {
        throw new TripNotFoundError(tripToSave.id);
      }

      const summary = await getConfirmedReservationSummary(transaction, tripToSave.id);
      const occupiedSeats = summary.confirmedSeatCount;

      assertTripUpdateIsAllowed(currentTrip, tripToSave, occupiedSeats);
      assertCapacityIsAvailable(tripToSave.capacity, occupiedSeats);

      if (tripToSave.status === TRIP_STATUS.CANCELLED) {
        assertTripCanBeCancelled(occupiedSeats);
      }

      if (
        currentTrip.status === TRIP_STATUS.SCHEDULED &&
        tripToSave.status !== TRIP_STATUS.SCHEDULED &&
        currentTrip.historySnapshotAt === null
      ) {
        savedTrip = {
          ...tripToSave,
          historyReservationCount: summary.confirmedReservationCount,
          historySeatCount: summary.confirmedSeatCount,
          historySnapshotAt: tripToSave.updatedAt,
        };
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
          history_reservation_count = ?,
          history_seat_count = ?,
          history_snapshot_at = ?,
          updated_at = ?
        WHERE id = ?;`,
        savedTrip.origin,
        savedTrip.destination,
        savedTrip.travelDate,
        savedTrip.departureTime,
        savedTrip.pricePerPerson,
        savedTrip.capacity,
        savedTrip.contactPhone1,
        savedTrip.contactPhone2,
        savedTrip.notes,
        savedTrip.status,
        savedTrip.historyReservationCount,
        savedTrip.historySeatCount,
        savedTrip.historySnapshotAt,
        savedTrip.updatedAt,
        savedTrip.id,
      );

      if (result.changes !== 1) {
        throw new TripNotFoundError(tripToSave.id);
      }
    });

    return savedTrip;
  }

  getConfirmedSeatCount(tripId: number): Promise<number> {
    return getConfirmedSeatCount(this.database, tripId);
  }
}
