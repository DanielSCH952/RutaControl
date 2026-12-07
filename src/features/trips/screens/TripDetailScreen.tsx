import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { TripDetailsView } from '@/features/trips/components/TripDetailsView';
import {
  loadTripSnapshot,
  type TripSnapshot,
} from '@/features/trips/services/trip-data';
import { getErrorMessage, parseTripId } from '@/features/trips/utils/trip-formatters';
import { openNativeShare } from '@/features/sharing/services/native-share';
import { buildTripShareText } from '@/features/sharing/services/share-text';
import { getAppUseCases } from '@/infrastructure/app-use-cases';

type TripAction = 'complete' | 'cancel';

export function TripDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const tripId = parseTripId(params.id);
  const [snapshot, setSnapshot] = useState<TripSnapshot | null>(null);
  const [loading, setLoading] = useState(tripId !== null);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<TripAction | null>(null);

  const loadTrip = useCallback(async () => {
    if (tripId === null) {
      return;
    }
    setError(null);
    try {
      const useCases = await getAppUseCases();
      setSnapshot(await loadTripSnapshot(useCases, tripId));
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'No se pudo consultar el detalle del viaje.'));
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      void loadTrip();
    }, [loadTrip]),
  );

  const shareReservationList = async () => {
    if (!snapshot) {
      return;
    }

    try {
      const shareText = buildTripShareText({
        trip: snapshot.trip,
        reservations: snapshot.reservations,
        routePoints: snapshot.routePoints,
      });
      if (shareText === null) {
        return;
      }
      await openNativeShare(shareText);
    } catch (shareError) {
      setError(getErrorMessage(shareError, 'No se pudo abrir el menú de compartir.'));
    }
  };

  const executeAction = async (action: TripAction) => {
    if (tripId === null || pendingAction) {
      return;
    }

    setPendingAction(action);
    setError(null);
    try {
      const useCases = await getAppUseCases();
      if (action === 'complete') {
        await useCases.completeTrip.execute(tripId);
      } else {
        await useCases.cancelTrip.execute(tripId);
      }
      setSnapshot(await loadTripSnapshot(useCases, tripId));
      Alert.alert(
        action === 'complete' ? 'Viaje finalizado' : 'Viaje cancelado',
        action === 'complete'
          ? 'El viaje quedó guardado como finalizado.'
          : 'El viaje quedó cancelado y ya no aparecerá entre los programados.',
      );
    } catch (actionError) {
      const message = getErrorMessage(
        actionError,
        `No se pudo ${action === 'complete' ? 'finalizar' : 'cancelar'} el viaje.`,
      );
      await loadTrip();
      setError(message);
    } finally {
      setPendingAction(null);
    }
  };

  const confirmAction = (action: TripAction) => {
    const isCompletion = action === 'complete';
    Alert.alert(
      isCompletion ? 'Finalizar viaje' : 'Cancelar viaje',
      isCompletion
        ? 'El viaje pasará a consulta histórica y no podrá editarse desde esta pantalla. ¿Deseas continuar?'
        : 'El viaje quedará cancelado. Esta acción no se puede revertir desde la aplicación. ¿Deseas continuar?',
      [
        { text: 'No, volver', style: 'cancel' },
        {
          text: isCompletion ? 'Sí, finalizar' : 'Sí, cancelar',
          style: isCompletion ? 'default' : 'destructive',
          onPress: () => void executeAction(action),
        },
      ],
    );
  };

  if (tripId === null) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="Identificador no válido"
          message="No se pudo identificar el viaje solicitado."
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
          title="Cargando el detalle"
          message="Consultando el viaje, su ruta y disponibilidad…"
        />
      </Screen>
    );
  }

  if (error && !snapshot) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo abrir el viaje"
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

  return (
    <Screen>
      <TripDetailsView
        error={error}
        onCancel={() => confirmAction('cancel')}
        onComplete={() => confirmAction('complete')}
        onEdit={() =>
          router.push({ pathname: '/trips/edit/[id]', params: { id: String(tripId) } })
        }
        onReservations={() =>
          router.push({
            pathname: '/reservations/trip/[tripId]',
            params: { tripId: String(tripId) },
          })
        }
        onShareList={() => void shareReservationList()}
        pendingAction={pendingAction}
        snapshot={snapshot}
      />
    </Screen>
  );
}
