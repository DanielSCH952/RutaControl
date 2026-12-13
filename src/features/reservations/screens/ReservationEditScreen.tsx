import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import type { Reservation } from '@/domain/entities/reservation';
import { ReservationForm } from '@/features/reservations/components/ReservationForm';
import {
  reservationToFormValues,
  toReservationInput,
} from '@/features/reservations/utils/reservation-form';
import type { ReservationFormValues } from '@/features/reservations/validators/reservation-form.schema';
import { loadTripSnapshot, type TripSnapshot } from '@/features/trips/services/trip-data';
import { getErrorMessage, parseTripId } from '@/features/trips/utils/trip-formatters';
import { getAppUseCases } from '@/infrastructure/app-use-cases';

type EditState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      snapshot: TripSnapshot;
      reservation: Reservation;
      values: ReservationFormValues;
    };

export function ReservationEditScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const reservationId = parseTripId(params.id);
  const [editState, setEditState] = useState<EditState>({ status: 'loading' });

  const loadEdit = useCallback(async (): Promise<EditState> => {
    if (reservationId === null) {
      return { status: 'error', message: 'No se pudo identificar la reservación solicitada.' };
    }
    try {
      const useCases = await getAppUseCases();
      const reservation = await useCases.getReservationById.execute(reservationId);
      const snapshot = await loadTripSnapshot(useCases, reservation.tripId);
      return {
        status: 'ready',
        snapshot,
        reservation,
        values: reservationToFormValues(reservation),
      };
    } catch (error) {
      return {
        status: 'error',
        message: getErrorMessage(error, 'No se pudo cargar la reservación para editarla.'),
      };
    }
  }, [reservationId]);

  useEffect(() => {
    let mounted = true;
    void loadEdit().then((result) => {
      if (mounted) {
        setEditState(result);
      }
    });
    return () => {
      mounted = false;
    };
  }, [loadEdit]);

  const saveChanges = async (values: ReservationFormValues) => {
    if (reservationId === null) {
      return;
    }
    const useCases = await getAppUseCases();
    await useCases.updateReservation.execute(reservationId, toReservationInput(values));
    Alert.alert('Cambios guardados', 'La reservación se actualizó correctamente.');
    router.back();
  };

  if (editState.status === 'loading') {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Cargando la reservación"
          message="Consultando sus datos, el viaje y la disponibilidad…"
        />
      </Screen>
    );
  }

  if (editState.status === 'error') {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo abrir la edición"
          message={editState.message}
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (editState.reservation.status !== RESERVATION_STATUS.CONFIRMED) {
    return (
      <Screen>
        <StateView
          title="Esta reservación no puede editarse"
          message="Una reservación cancelada no puede editarse ni volver a ocupar asientos."
          actionLabel="Ver detalle"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ReservationForm
        initialValues={editState.values}
        onSubmit={saveChanges}
        submitLabel="Guardar cambios"
        tripSnapshot={editState.snapshot}
      />
    </Screen>
  );
}