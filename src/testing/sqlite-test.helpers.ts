import type { SQLiteDatabase } from 'expo-sqlite';

import type { NewReservation, ReservationInput } from '@/domain/entities/reservation';
import type { NewRoutePoint, RoutePoint } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { ROUTE_POINT_TYPE } from '@/domain/enums/route-point-type';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';
import { makeTrip, TEST_TIMESTAMP } from './trip-test.helpers';

export async function createTestTrip(
  database: SQLiteDatabase,
  overrides: Partial<Trip> = {},
): Promise<Trip> {
  const { id: _id, ...newTrip } = makeTrip(overrides);
  return new SQLiteTripRepository(database).create(newTrip);
}

export function makeNewRoutePoints(tripId: number): NewRoutePoint[] {
  return [
    {
      tripId,
      name: 'Origen',
      reference: 'Terminal norte',
      estimatedTime: '06:40',
      position: 1,
      pointType: ROUTE_POINT_TYPE.ORIGIN,
      createdAt: TEST_TIMESTAMP,
    },
    {
      tripId,
      name: 'Centro',
      reference: 'Parque central',
      estimatedTime: '07:00',
      position: 2,
      pointType: ROUTE_POINT_TYPE.INTERMEDIATE,
      createdAt: TEST_TIMESTAMP,
    },
    {
      tripId,
      name: 'Destino',
      reference: 'Terminal sur',
      estimatedTime: '08:00',
      position: 3,
      pointType: ROUTE_POINT_TYPE.DESTINATION,
      createdAt: TEST_TIMESTAMP,
    },
  ];
}

export function makeReservationInput(
  points: RoutePoint[],
  overrides: Partial<ReservationInput> = {},
): ReservationInput {
  const origin = points[0] as RoutePoint;
  const destination = points[points.length - 1] as RoutePoint;
  return {
    passengerName: '  Ana Pérez  ',
    passengerPhone: undefined,
    boardingPointId: origin.id,
    dropoffPointId: destination.id,
    boardingTime: '06:40',
    seatCount: 1,
    customLocationsConfirmed: false,
    notes: null,
    ...overrides,
  };
}

export function makeNewReservation(
  tripId: number,
  points: RoutePoint[],
  overrides: Partial<NewReservation> = {},
): NewReservation {
  const origin = points[0] as RoutePoint;
  const destination = points[points.length - 1] as RoutePoint;
  return {
    tripId,
    passengerName: 'Ana Pérez',
    passengerPhone: null,
    boardingPointId: origin.id,
    boardingCustom: null,
    dropoffPointId: destination.id,
    dropoffCustom: null,
    boardingTime: '06:40',
    seatCount: 1,
    pricePerPerson: 20000,
    status: RESERVATION_STATUS.CONFIRMED,
    notes: null,
    createdAt: TEST_TIMESTAMP,
    updatedAt: TEST_TIMESTAMP,
    ...overrides,
  };
}
