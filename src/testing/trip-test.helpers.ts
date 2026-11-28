import type { TripRepository } from '@/application/repositories/trip.repository';
import type { NewTrip, Trip, TripDetailsInput } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { TripNotFoundError } from '@/domain/errors/trip.error';

export const TEST_TIMESTAMP = '2026-11-27T12:30:00.000Z';
export const testClock = () => new Date(TEST_TIMESTAMP);

export function makeTripInput(
  overrides: Partial<TripDetailsInput> = {},
): TripDetailsInput {
  return {
    origin: '  Huejutla  ',
    destination: '  Pachuca  ',
    travelDate: '2026-12-15',
    departureTime: '06:40',
    pricePerPerson: 20000,
    capacity: 15,
    contactPhone1: ' 2311464675 ',
    contactPhone2: null,
    notes: '  Salida puntual  ',
    ...overrides,
  };
}

export function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 1,
    ...makeTripInput(),
    origin: 'Huejutla',
    destination: 'Pachuca',
    contactPhone1: '2311464675',
    contactPhone2: null,
    notes: 'Salida puntual',
    status: TRIP_STATUS.SCHEDULED,
    historyReservationCount: 0,
    historySeatCount: 0,
    historySnapshotAt: null,
    createdAt: TEST_TIMESTAMP,
    updatedAt: TEST_TIMESTAMP,
    ...overrides,
  };
}

export class InMemoryTripRepository implements TripRepository {
  private readonly trips = new Map<number, Trip>();
  private readonly confirmedSeats = new Map<number, number>();
  private nextId = 1;

  async create(trip: NewTrip): Promise<Trip> {
    const createdTrip = { ...trip, id: this.nextId++ };
    this.trips.set(createdTrip.id, createdTrip);
    return createdTrip;
  }

  async findById(tripId: number): Promise<Trip | null> {
    return this.trips.get(tripId) ?? null;
  }

  async findAll(): Promise<Trip[]> {
    return [...this.trips.values()];
  }

  async save(trip: Trip): Promise<Trip> {
    if (!this.trips.has(trip.id)) {
      throw new TripNotFoundError(trip.id);
    }

    this.trips.set(trip.id, trip);
    return trip;
  }

  async getConfirmedSeatCount(tripId: number): Promise<number> {
    return this.confirmedSeats.get(tripId) ?? 0;
  }

  seed(trip: Trip): void {
    this.trips.set(trip.id, trip);
    this.nextId = Math.max(this.nextId, trip.id + 1);
  }

  setConfirmedSeats(tripId: number, seatCount: number): void {
    this.confirmedSeats.set(tripId, seatCount);
  }
}
