import type { Reservation } from '@/domain/entities/reservation';
import type { RoutePoint } from '@/domain/entities/route-point';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { ROUTE_POINT_TYPE } from '@/domain/enums/route-point-type';
import type { TripFormValues } from '@/features/trips/validators/trip-form.schema';
import { TEST_TIMESTAMP } from '@/testing/trip-test.helpers';

export function makeTripFormValues(
  overrides: Partial<TripFormValues> = {},
): TripFormValues {
  return {
    origin: 'Huejutla',
    destination: 'Pachuca',
    travelDate: '2026-12-15',
    departureTime: '06:40',
    price: '200.00',
    capacity: '15',
    contactPhone1: '2311464675',
    contactPhone2: '',
    notes: 'Salida puntual',
    originReference: 'Terminal norte',
    destinationReference: 'Terminal sur',
    destinationTime: '08:00',
    originPointId: 1,
    destinationPointId: 3,
    intermediatePoints: [
      {
        id: 2,
        name: 'Centro',
        reference: 'Parque central',
        estimatedTime: '07:00',
      },
    ],
    ...overrides,
  };
}

export function makeRoutePoints(tripId = 1): RoutePoint[] {
  return [
    {
      id: 1,
      tripId,
      name: 'Huejutla',
      reference: 'Terminal norte',
      estimatedTime: '06:40',
      position: 1,
      pointType: ROUTE_POINT_TYPE.ORIGIN,
      createdAt: TEST_TIMESTAMP,
    },
    {
      id: 2,
      tripId,
      name: 'Centro',
      reference: 'Parque central',
      estimatedTime: '07:00',
      position: 2,
      pointType: ROUTE_POINT_TYPE.INTERMEDIATE,
      createdAt: TEST_TIMESTAMP,
    },
    {
      id: 3,
      tripId,
      name: 'Pachuca',
      reference: 'Terminal sur',
      estimatedTime: '08:00',
      position: 3,
      pointType: ROUTE_POINT_TYPE.DESTINATION,
      createdAt: TEST_TIMESTAMP,
    },
  ];
}

export function makeReservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: 1,
    tripId: 1,
    passengerName: 'Ana Pérez',
    passengerPhone: null,
    boardingPointId: 1,
    boardingCustom: null,
    dropoffPointId: 3,
    dropoffCustom: null,
    boardingTime: '06:40',
    seatCount: 2,
    pricePerPerson: 20000,
    status: RESERVATION_STATUS.CONFIRMED,
    notes: null,
    createdAt: TEST_TIMESTAMP,
    updatedAt: TEST_TIMESTAMP,
    ...overrides,
  };
}
