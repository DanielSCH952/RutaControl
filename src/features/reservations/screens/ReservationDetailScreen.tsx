import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import type { Reservation } from '@/domain/entities/reservation';
import { ReservationDetailsView } from '@/features/reservations/components/ReservationDetailsView';
import { loadTripSnapshot, type TripSnapshot } from '@/features/trips/services/trip-data';
import { getErrorMessage, parseTripId } from '@/features/trips/utils/trip-formatters';
import { openNativeShare } from '@/features/sharing/services/native-share';
import { buildReservationShareText } from '@/features/sharing/services/share-text';
import { getAppUseCases, type AppUseCases } from '@/infrastructure/app-use-cases';

type DetailState = { reservation: Reservation; tripSnapshot: TripSnapshot };

async function loadDetail(useCases: AppUseCases, reservationId: number): Promise<DetailState> {
  const reservation = await useCases.getReservationById.execute(reservationId);
  const tripSnapshot = await loadTripSnapshot(useCases, reservation.tripId);
  return { reservation, tripSnapshot };
}

export function ReservationDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const reservationId = parseTripId(params.id);
  const [detail, setDetail] = useState<DetailState | null>(null);
  const [loading, setLoading] = useState(reservationId !== null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadReservation = useCallback(async () => {
    if (reservationId === null) {
      return;
    }
    setError(null);
    try {
      const useCases = await getAppUseCases();
      setDetail(await loadDetail(useCases, reservationId));
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'No se pudo consultar la reservación.'));
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useFocusEffect(
    useCallback(() => {
      void loadReservation();
    }, [loadReservation]),
  );

  const cancelReservation = async () => {
    if (reservationId === null || cancelling) {
      return;
    }
    setCancelling(true);
    setError(null);
    try {
      const useCases = await getAppUseCases();
      await useCases.cancelReservation.execute(reservationId);
      setDetail(await loadDetail(useCases, reservationId));
      Alert.alert(
        'Reservación cancelada',
        'Los asientos quedaron disponibles nuevamente para este viaje.',
      );
    } catch (cancelError) {
      const message = getErrorMessage(cancelError, 'No se pudo cancelar la reservación.');
      await loadReservation();
      setError(message);
    } finally {
      setCancelling(false);
    }
  };

  const shareReservation = async () => {
    if (!detail) {
      return;
    }

    try {
      await openNativeShare(
        buildReservationShareText({
          trip: detail.tripSnapshot.trip,
          reservation: detail.reservation,
          routePoints: detail.tripSnapshot.routePoints,
        }),
      );
    } catch (shareError) {
      setError(getErrorMessage(shareError, 'No se pudo abrir el menú de compartir.'));
    }
  };

  const confirmCancellation = () => {
    Alert.alert(
      'Cancelar reservación',
      'La reservación dejará de ocupar asientos y conservará su estado cancelado. ¿Deseas continuar?',
      [
        { text: 'No, volver', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: () => void cancelReservation(),
        },
      ],
    );
  };

  if (reservationId === null) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="Identificador no válido"
          message="No se pudo identificar la reservación solicitada."
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (loading && !detail) {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Cargando la reservación"
          message="Consultando sus datos y el viaje relacionado…"
        />
      </Screen>
    );
  }

  if (error && !detail) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo abrir la reservación"
          message={error}
          actionLabel="Reintentar"
          onAction={() => {
            setLoading(true);
            void loadReservation();
          }}
        />
      </Screen>
    );
  }

  if (!detail) {
    return null;
  }

  return (
    <Screen>
      <ReservationDetailsView
        cancelling={cancelling}
        error={error}
        onCancel={confirmCancellation}
        onShare={() => void shareReservation()}
        reservation={detail.reservation}
        tripSnapshot={detail.tripSnapshot}
      />
    </Screen>
  );
}