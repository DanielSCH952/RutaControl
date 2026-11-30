import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { TripForm } from '@/features/trips/components/TripForm';
import {
  loadTripSnapshot,
  updateTripWithRoute,
  type TripSnapshot,
} from '@/features/trips/services/trip-data';
import { getErrorMessage, parseTripId } from '@/features/trips/utils/trip-formatters';
import { tripToFormValues } from '@/features/trips/utils/trip-form';
import type { TripFormValues } from '@/features/trips/validators/trip-form.schema';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { getAppUseCases } from '@/infrastructure/app-use-cases';

export function TripEditScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const tripId = parseTripId(params.id);
  const [snapshot, setSnapshot] = useState<TripSnapshot | null>(null);
  const [loading, setLoading] = useState(tripId !== null);
  const [error, setError] = useState<string | null>(null);

  const loadTrip = useCallback(async () => {
    if (tripId === null) {
      return;
    }
    setError(null);
    try {
      const useCases = await getAppUseCases();
      setSnapshot(await loadTripSnapshot(useCases, tripId));
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'No se pudo cargar el viaje para editarlo.'));
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      void loadTrip();
    }, [loadTrip]),
  );

  if (tripId === null) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="Identificador no válido"
          message="No se pudo identificar el viaje que quieres editar."
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (loading && !snapshot) {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Cargando el viaje"
          message="Consultando sus datos y las restricciones de edición…"
        />
      </Screen>
    );
  }

  if (error && !snapshot) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo abrir la edición"
          message={error}
          actionLabel="Reintentar"
          onAction={() => {
            setLoading(true);
            void loadTrip();
          }}
        />
      </Screen>
    );
  }

  if (!snapshot) {
    return null;
  }

  if (snapshot.trip.status !== TRIP_STATUS.SCHEDULED) {
    return (
      <Screen>
        <StateView
          title="Este viaje es de solo consulta"
          message="Los viajes finalizados o cancelados no se pueden editar."
          actionLabel="Ver detalle"
          onAction={() =>
            router.replace({ pathname: '/trips/[id]', params: { id: String(tripId) } })
          }
        />
      </Screen>
    );
  }

  const saveChanges = async (values: TripFormValues) => {
    const useCases = await getAppUseCases();
    await updateTripWithRoute(
      useCases,
      tripId,
      values,
      snapshot.routePoints,
      snapshot.reservations,
      snapshot.occupiedSeats,
    );
    Alert.alert('Cambios guardados', 'La información del viaje se actualizó correctamente.');
    router.back();
  };

  return (
    <Screen>
      <TripForm
        generalLocked={snapshot.occupiedSeats > 0}
        initialValues={tripToFormValues(snapshot.trip, snapshot.routePoints)}
        occupiedSeats={snapshot.occupiedSeats}
        onSubmit={saveChanges}
        submitLabel="Guardar cambios"
      />
    </Screen>
  );
}
