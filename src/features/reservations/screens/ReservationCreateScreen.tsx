import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { ReservationForm } from '@/features/reservations/components/ReservationForm';
import { createReservationFormDefaults, toReservationInput } from '@/features/reservations/utils/reservation-form';
import type { ReservationFormValues } from '@/features/reservations/validators/reservation-form.schema';
import { loadTripSnapshot, type TripSnapshot } from '@/features/trips/services/trip-data';
import { getErrorMessage, parseTripId } from '@/features/trips/utils/trip-formatters';
import { getAppUseCases } from '@/infrastructure/app-use-cases';

type FormState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; snapshot: TripSnapshot; values: ReservationFormValues };

export function ReservationCreateScreen() {
  const params = useLocalSearchParams<{ tripId: string }>();
  const tripId = parseTripId(params.tripId);
  const [formState, setFormState] = useState<FormState>({ status: 'loading' });

  const loadForm = useCallback(async (): Promise<FormState> => {
    if (tripId === null) {
      return { status: 'error', message: 'No se pudo identificar el viaje seleccionado.' };
    }
    try {
      const useCases = await getAppUseCases();
      const snapshot = await loadTripSnapshot(useCases, tripId);
      return {
        status: 'ready',
        snapshot,
        values: createReservationFormDefaults(snapshot.trip, snapshot.routePoints),
      };
    } catch (error) {
      return {
        status: 'error',
        message: getErrorMessage(error, 'No se pudo preparar la reservación.'),
      };
    }
  }, [tripId]);

  useEffect(() => {
    let mounted = true;
    void loadForm().then((result) => {
      if (mounted) {
        setFormState(result);
      }
    });
    return () => {
      mounted = false;
    };
  }, [loadForm]);

  const saveReservation = async (values: ReservationFormValues) => {
    if (tripId === null) {
      return;
    }
    const useCases = await getAppUseCases();
    const reservation = await useCases.createReservation.execute(
      tripId,
      toReservationInput(values),
    );
    Alert.alert(
      'Reservación creada',
      `La reservación quedó confirmada y ocupa ${reservation.seatCount} ${reservation.seatCount === 1 ? 'asiento' : 'asientos'}.`,
    );
    router.replace({ pathname: '/reservations/[id]', params: { id: String(reservation.id) } });
  };

  if (formState.status === 'loading') {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Preparando la reservación"
          message="Consultando el viaje, su ruta y disponibilidad…"
        />
      </Screen>
    );
  }

  if (formState.status === 'error') {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo preparar el formulario"
          message={formState.message}
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (formState.snapshot.trip.status === TRIP_STATUS.CANCELLED) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="El viaje no admite reservaciones"
          message="Un viaje cancelado no puede recibir nuevas reservaciones."
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ReservationForm
        initialValues={formState.values}
        onSubmit={saveReservation}
        tripSnapshot={formState.snapshot}
      />
    </Screen>
  );
}