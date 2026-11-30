import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { MessageBanner } from '@/components/feedback/MessageBanner';
import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { TripCard } from '@/features/trips/components/TripCard';
import {
  loadScheduledTrips,
  type TripListEntry,
} from '@/features/trips/services/trip-data';
import { getErrorMessage } from '@/features/trips/utils/trip-formatters';
import { getAppUseCases } from '@/infrastructure/app-use-cases';
import { colors, spacing } from '@/theme/tokens';

export function TripListScreen() {
  const [entries, setEntries] = useState<TripListEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    setRefreshing(true);
    setError(null);

    try {
      const useCases = await getAppUseCases();
      const result = await loadScheduledTrips(useCases);
      setEntries(result);
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'No se pudieron consultar los viajes.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTrips();
    }, [loadTrips]),
  );

  const openCreateScreen = () => router.push('/trips/create');
  const tripCount = entries?.length ?? 0;

  if (loading) {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Cargando viajes"
          message="Consultando la información guardada en este dispositivo…"
        />
      </Screen>
    );
  }

  if (error && entries === null) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No pudimos cargar los viajes"
          message={error}
          actionLabel="Reintentar"
          onAction={() => {
            setLoading(true);
            void loadTrips();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={entries ?? []}
        keyExtractor={(entry) => String(entry.trip.id)}
        renderItem={({ item }) => (
          <TripCard
            entry={item}
            onPress={() =>
              router.push({ pathname: '/trips/[id]', params: { id: String(item.trip.id) } })
            }
          />
        )}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text style={styles.eyebrow}>RUTA CONTROL</Text>
              <Text style={styles.title}>Tus viajes</Text>
              <Text style={styles.subtitle}>
                {tripCount === 0
                  ? 'Organiza tu próxima salida y su recorrido.'
                  : `${tripCount} ${tripCount === 1 ? 'viaje programado' : 'viajes programados'}`}
              </Text>
            </View>
            <AppButton
              label="+ Nuevo viaje"
              onPress={openCreateScreen}
              testID="create-trip-button"
            />
          </View>
        }
        ListEmptyComponent={
          <StateView
            compact
            title="Aún no hay viajes programados"
            message="Crea el primer viaje para definir su salida, capacidad y puntos de ruta."
            actionLabel="Crear un viaje"
            onAction={openCreateScreen}
          />
        }
        ListFooterComponent={
          <View>
            {error ? (
              <MessageBanner variant="error" message={`${error} Desliza para reintentar.`} />
            ) : null}
          </View>
        }
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => void loadTrips()}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  heading: {
    gap: spacing.xs,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  separator: {
    height: spacing.xs,
  },
});
