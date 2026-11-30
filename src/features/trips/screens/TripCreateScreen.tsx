import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { TripForm } from '@/features/trips/components/TripForm';
import {
  createTripWithRoute,
  TripRoutePersistenceError,
} from '@/features/trips/services/trip-data';
import { getErrorMessage } from '@/features/trips/utils/trip-formatters';
import { createTripFormDefaults } from '@/features/trips/utils/trip-form';
import type { TripFormValues } from '@/features/trips/validators/trip-form.schema';
import { getAppUseCases } from '@/infrastructure/app-use-cases';

type DefaultsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; values: TripFormValues };

export function TripCreateScreen() {
  const [defaults, setDefaults] = useState<DefaultsState>({ status: 'loading' });
  const [partialTrip, setPartialTrip] = useState<{ id: number; message: string } | null>(null);

  const loadDefaults = useCallback(async (): Promise<Exclude<DefaultsState, { status: 'loading' }>> => {
    try {
      const useCases = await getAppUseCases();
      const settings = await useCases.getSettings.execute();
      return { status: 'ready', values: createTripFormDefaults(settings) };
    } catch (error) {
      return {
        status: 'error',
        message: getErrorMessage(error, 'No se pudo cargar la configuración inicial.'),
      };
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    void loadDefaults().then((result) => {
      if (isMounted) {
        setDefaults(result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [loadDefaults]);

  const saveTrip = async (values: TripFormValues) => {
    try {
      const useCases = await getAppUseCases();
      const trip = await createTripWithRoute(useCases, values);
      Alert.alert('Viaje creado', 'El viaje y su ruta quedaron guardados correctamente.');
      router.replace({ pathname: '/trips/[id]', params: { id: String(trip.id) } });
    } catch (error) {
      if (error instanceof TripRoutePersistenceError && error.operation === 'create') {
        setPartialTrip({ id: error.tripId, message: error.message });
        return;
      }
      throw error;
    }
  };

  if (partialTrip) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="Completa la ruta del viaje"
          message={partialTrip.message}
          actionLabel="Abrir edición"
          onAction={() =>
            router.replace({
              pathname: '/trips/edit/[id]',
              params: { id: String(partialTrip.id) },
            })
          }
        />
      </Screen>
    );
  }

  if (defaults.status === 'loading') {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Preparando el formulario"
          message="Aplicando la capacidad y los contactos predeterminados…"
        />
      </Screen>
    );
  }

  if (defaults.status === 'error') {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo preparar el formulario"
          message={defaults.message}
          actionLabel="Reintentar"
          onAction={() => {
            setDefaults({ status: 'loading' });
            void loadDefaults().then(setDefaults);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <TripForm
        initialValues={defaults.values}
        onSubmit={saveTrip}
        submitLabel="Crear viaje"
      />
    </Screen>
  );
}
