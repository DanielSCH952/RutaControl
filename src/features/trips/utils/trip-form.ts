import type { AppSettings } from '@/domain/entities/settings';
import type { RoutePoint, RoutePointInput } from '@/domain/entities/route-point';
import type { Trip, TripDetailsInput } from '@/domain/entities/trip';
import { ROUTE_POINT_TYPE } from '@/domain/enums/route-point-type';
import type { TripFormValues } from '@/features/trips/validators/trip-form.schema';
import {
  centsToPriceInput,
  getTodayDateInput,
  priceInputToCents,
} from '@/features/trips/utils/trip-formatters';

export type RoutePointDraft = RoutePointInput & { id?: number };

export function createTripFormDefaults(settings: AppSettings): TripFormValues {
  return {
    origin: '',
    destination: '',
    travelDate: getTodayDateInput(),
    departureTime: '',
    price: '',
    capacity: String(settings.defaultCapacity),
    contactPhone1: settings.defaultContactPhone1 ?? '',
    contactPhone2: settings.defaultContactPhone2 ?? '',
    notes: '',
    originReference: '',
    destinationReference: '',
    destinationTime: '',
    originPointId: undefined,
    destinationPointId: undefined,
    intermediatePoints: [],
  };
}

export function tripToFormValues(trip: Trip, routePoints: RoutePoint[]): TripFormValues {
  const origin = routePoints.find((point) => point.pointType === ROUTE_POINT_TYPE.ORIGIN);
  const destination = routePoints.find(
    (point) => point.pointType === ROUTE_POINT_TYPE.DESTINATION,
  );

  return {
    origin: trip.origin,
    destination: trip.destination,
    travelDate: trip.travelDate,
    departureTime: trip.departureTime,
    price: centsToPriceInput(trip.pricePerPerson),
    capacity: String(trip.capacity),
    contactPhone1: trip.contactPhone1 ?? '',
    contactPhone2: trip.contactPhone2 ?? '',
    notes: trip.notes ?? '',
    originReference: origin?.reference ?? '',
    destinationReference: destination?.reference ?? '',
    destinationTime: destination?.estimatedTime ?? '',
    originPointId: origin?.id,
    destinationPointId: destination?.id,
    intermediatePoints: routePoints
      .filter((point) => point.pointType === ROUTE_POINT_TYPE.INTERMEDIATE)
      .map((point) => ({
        id: point.id,
        name: point.name,
        reference: point.reference,
        estimatedTime: point.estimatedTime,
      })),
  };
}

export function toTripDetailsInput(values: TripFormValues): TripDetailsInput {
  return {
    origin: values.origin,
    destination: values.destination,
    travelDate: values.travelDate,
    departureTime: values.departureTime,
    pricePerPerson: priceInputToCents(values.price),
    capacity: Number(values.capacity),
    contactPhone1: values.contactPhone1 || null,
    contactPhone2: values.contactPhone2 || null,
    notes: values.notes || null,
  };
}

export function toRoutePointDrafts(values: TripFormValues): RoutePointDraft[] {
  return [
    {
      id: values.originPointId,
      name: values.origin,
      reference: values.originReference,
      estimatedTime: values.departureTime,
      pointType: ROUTE_POINT_TYPE.ORIGIN,
    },
    ...values.intermediatePoints.map((point) => ({
      ...point,
      pointType: ROUTE_POINT_TYPE.INTERMEDIATE,
    })),
    {
      id: values.destinationPointId,
      name: values.destination,
      reference: values.destinationReference,
      estimatedTime: values.destinationTime,
      pointType: ROUTE_POINT_TYPE.DESTINATION,
    },
  ];
}
