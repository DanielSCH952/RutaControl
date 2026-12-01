import { CancelReservation } from '@/application/use-cases/reservations/cancel-reservation';
import { CreateReservation } from '@/application/use-cases/reservations/create-reservation';
import { GetReservationById } from '@/application/use-cases/reservations/get-reservation-by-id';
import { GetReservationsByTrip } from '@/application/use-cases/reservations/get-reservations-by-trip';
import { CreateRoutePoint } from '@/application/use-cases/route-points/create-route-point';
import { CreateRoute } from '@/application/use-cases/route-points/create-route';
import { DeleteRoutePoint } from '@/application/use-cases/route-points/delete-route-point';
import { GetRoutePointsByTrip } from '@/application/use-cases/route-points/get-route-points-by-trip';
import { ReorderRoutePoints } from '@/application/use-cases/route-points/reorder-route-points';
import { UpdateRoutePoint } from '@/application/use-cases/route-points/update-route-point';
import { GetSettings } from '@/application/use-cases/settings/get-settings';
import { CancelTrip } from '@/application/use-cases/trips/cancel-trip';
import { CompleteTrip } from '@/application/use-cases/trips/complete-trip';
import { CreateTrip } from '@/application/use-cases/trips/create-trip';
import { GetTripById } from '@/application/use-cases/trips/get-trip-by-id';
import { GetTrips } from '@/application/use-cases/trips/get-trips';
import { UpdateTrip } from '@/application/use-cases/trips/update-trip';
import { getDatabase } from '@/infrastructure/database/connection';
import { SQLiteReservationRepository } from '@/infrastructure/database/repositories/reservation.repository';
import { SQLiteRoutePointRepository } from '@/infrastructure/database/repositories/route-point.repository';
import { SQLiteSettingsRepository } from '@/infrastructure/database/repositories/settings.repository';
import { SQLiteTripRepository } from '@/infrastructure/database/repositories/trip.repository';

async function createAppUseCases() {
  const database = await getDatabase();
  const tripRepository = new SQLiteTripRepository(database);
  const routePointRepository = new SQLiteRoutePointRepository(database);
  const reservationRepository = new SQLiteReservationRepository(database);
  const settingsRepository = new SQLiteSettingsRepository(database);

  return {
    createTrip: new CreateTrip(tripRepository, undefined, settingsRepository),
    getTrips: new GetTrips(tripRepository),
    getTripById: new GetTripById(tripRepository),
    updateTrip: new UpdateTrip(tripRepository),
    completeTrip: new CompleteTrip(tripRepository),
    cancelTrip: new CancelTrip(tripRepository),
    getSettings: new GetSettings(settingsRepository),
    getRoutePointsByTrip: new GetRoutePointsByTrip(routePointRepository, tripRepository),
    createRoute: new CreateRoute(routePointRepository, tripRepository),
    createRoutePoint: new CreateRoutePoint(routePointRepository, tripRepository),
    updateRoutePoint: new UpdateRoutePoint(routePointRepository, tripRepository),
    deleteRoutePoint: new DeleteRoutePoint(routePointRepository, tripRepository),
    reorderRoutePoints: new ReorderRoutePoints(routePointRepository, tripRepository),
    getReservationsByTrip: new GetReservationsByTrip(reservationRepository, tripRepository),
    getReservationById: new GetReservationById(reservationRepository),
    createReservation: new CreateReservation(
      reservationRepository,
      tripRepository,
      routePointRepository,
    ),
    cancelReservation: new CancelReservation(reservationRepository),
  };
}

export type AppUseCases = Awaited<ReturnType<typeof createAppUseCases>>;

let useCasesPromise: Promise<AppUseCases> | null = null;

export function getAppUseCases(): Promise<AppUseCases> {
  if (!useCasesPromise) {
    useCasesPromise = createAppUseCases().catch((error: unknown) => {
      useCasesPromise = null;
      throw error;
    });
  }

  return useCasesPromise;
}
