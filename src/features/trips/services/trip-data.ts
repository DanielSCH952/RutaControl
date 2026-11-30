import type { Reservation } from '@/domain/entities/reservation';
import type { RoutePoint, RoutePointInput } from '@/domain/entities/route-point';
import type { Trip } from '@/domain/entities/trip';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import type { TripFormValues } from '@/features/trips/validators/trip-form.schema';
import {
  getTripAvailability,
  type TripAvailability,
} from '@/features/trips/utils/trip-availability';
import { getErrorMessage } from '@/features/trips/utils/trip-formatters';
import {
  toRoutePointDrafts,
  toTripDetailsInput,
  type RoutePointDraft,
} from '@/features/trips/utils/trip-form';
import type { AppUseCases } from '@/infrastructure/app-use-cases';

export type TripListEntry = TripAvailability & { trip: Trip };

export type TripSnapshot = TripAvailability & {
  trip: Trip;
  routePoints: RoutePoint[];
  reservations: Reservation[];
};

export class TripRoutePersistenceError extends Error {
  constructor(
    public readonly operation: 'create' | 'update',
    public readonly tripId: number,
    public readonly originalError: unknown,
  ) {
    const baseMessage =
      operation === 'create'
        ? 'El viaje se creó, pero no se pudo guardar su ruta.'
        : 'Los datos generales se guardaron, pero la ruta no pudo actualizarse.';
    super(`${baseMessage} ${getErrorMessage(originalError, 'Inténtalo de nuevo.')}`);
    this.name = 'TripRoutePersistenceError';
  }
}

export async function loadScheduledTrips(useCases: AppUseCases): Promise<TripListEntry[]> {
  const trips = await useCases.getTrips.execute();
  const scheduledTrips = trips.filter((trip) => trip.status === TRIP_STATUS.SCHEDULED);

  return Promise.all(
    scheduledTrips.map(async (trip) => {
      const reservations = await useCases.getReservationsByTrip.execute(trip.id);
      return { trip, ...getTripAvailability(trip, reservations) };
    }),
  );
}

export async function loadTripSnapshot(
  useCases: AppUseCases,
  tripId: number,
): Promise<TripSnapshot> {
  const [trip, routePoints, reservations] = await Promise.all([
    useCases.getTripById.execute(tripId),
    useCases.getRoutePointsByTrip.execute(tripId),
    useCases.getReservationsByTrip.execute(tripId),
  ]);

  return { trip, routePoints, reservations, ...getTripAvailability(trip, reservations) };
}

export async function createTripWithRoute(
  useCases: AppUseCases,
  values: TripFormValues,
): Promise<Trip> {
  const trip = await useCases.createTrip.execute(toTripDetailsInput(values));

  try {
    await useCases.createRoute.execute(trip.id, toRoutePointDrafts(values));
    return trip;
  } catch (error) {
    throw new TripRoutePersistenceError('create', trip.id, error);
  }
}

function hasPointChanges(point: RoutePoint, draft: RoutePointDraft): boolean {
  return (
    point.name !== draft.name ||
    point.reference !== draft.reference ||
    point.estimatedTime !== draft.estimatedTime ||
    point.pointType !== draft.pointType
  );
}

async function updateRoutePreservingReferences(
  useCases: AppUseCases,
  tripId: number,
  currentPoints: RoutePoint[],
  drafts: RoutePointDraft[],
): Promise<void> {
  const currentById = new Map(currentPoints.map((point) => [point.id, point]));
  const retainedIds = new Set(drafts.flatMap((draft) => (draft.id ? [draft.id] : [])));
  let latestPoints = currentPoints;

  for (const point of currentPoints) {
    if (!retainedIds.has(point.id)) {
      latestPoints = await useCases.deleteRoutePoint.execute(tripId, point.id);
    }
  }

  for (const draft of drafts) {
    if (draft.id) {
      const currentPoint = currentById.get(draft.id);
      if (currentPoint && hasPointChanges(currentPoint, draft)) {
        const { id: _id, ...input } = draft;
        latestPoints = await useCases.updateRoutePoint.execute(tripId, draft.id, input);
      }
    }
  }

  const knownIds = new Set(latestPoints.map((point) => point.id));
  const orderedIds = drafts.map((draft) => draft.id);

  for (const [index, draft] of drafts.entries()) {
    if (!draft.id) {
      const { id: _id, ...input } = draft;
      latestPoints = await useCases.createRoutePoint.execute(tripId, input);
      const createdPoint = latestPoints.find((point) => !knownIds.has(point.id));
      if (!createdPoint) {
        throw new Error('No se pudo identificar el nuevo punto de ruta.');
      }
      orderedIds[index] = createdPoint.id;
      knownIds.add(createdPoint.id);
    }
  }

  const completeOrderedIds = orderedIds.filter((id): id is number => id !== undefined);
  const hasDifferentOrder =
    completeOrderedIds.length === latestPoints.length &&
    completeOrderedIds.some((id, index) => latestPoints[index]?.id !== id);

  if (hasDifferentOrder) {
    await useCases.reorderRoutePoints.execute(tripId, completeOrderedIds);
  }
}

export async function updateTripWithRoute(
  useCases: AppUseCases,
  tripId: number,
  values: TripFormValues,
  currentPoints: RoutePoint[],
  reservations: Reservation[],
  occupiedSeats: number,
): Promise<Trip> {
  const trip = await useCases.updateTrip.execute(tripId, toTripDetailsInput(values));
  if (occupiedSeats > 0) {
    return trip;
  }

  const drafts = toRoutePointDrafts(values);
  try {
    if (reservations.length === 0) {
      const inputs: RoutePointInput[] = drafts.map(({ id: _id, ...input }) => input);
      await useCases.createRoute.execute(tripId, inputs);
    } else {
      await updateRoutePreservingReferences(useCases, tripId, currentPoints, drafts);
    }
    return trip;
  } catch (error) {
    throw new TripRoutePersistenceError('update', tripId, error);
  }
}
