import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { MessageBanner } from '@/components/feedback/MessageBanner';
import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { SectionCard } from '@/components/ui/SectionCard';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { ReservationCard } from '@/features/reservations/components/ReservationCard';
import { loadTripSnapshot, type TripSnapshot } from '@/features/trips/services/trip-data';
import { TripStatusBadge } from '@/features/trips/components/TripStatusBadge';
import { formatTravelDate, getErrorMessage, parseTripId } from '@/features/trips/utils/trip-formatters';
import { getAppUseCases } from '@/infrastructure/app-use-cases';
import { colors, spacing } from '@/theme/tokens';

export function ReservationListScreen() {
  const params = useLocalSearchParams<{ tripId: string }>();
  const tripId = parseTripId(params.tripId);
  const [snapshot, setSnapshot] = useState<TripSnapshot | null>(null);
  const [loading, setLoading] = useState(tripId !== null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReservations = useCallback(async () => {
    if (tripId === null) {
      return;
    }
    setRefreshing(true);
    setError(null);
    try {
      const useCases = await getAppUseCases();
      setSnapshot(await loadTripSnapshot(useCases, tripId));
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'No se pudieron consultar las reservaciones.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      void loadReservations();
    }, [loadReservations]),
  );

  const openCreateScreen = useCallback(() => {
    if (tripId !== null) {
      router.push({ pathname: '/reservations/create', params: { tripId: String(tripId) } });
    }
  }, [tripId]);

  if (tripId === null) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="Identificador no válido"
          message="No se pudo identificar el viaje seleccionado."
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
          title="Cargando reservaciones"
          message="Consultando los pasajeros y la disponibilidad del viaje…"
        />
      </Screen>
    );
  }

  if (error && !snapshot) {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudieron cargar las reservaciones"
          message={error}
          actionLabel="Reintentar"
          onAction={() => {
            setLoading(true);
            void loadReservations();
          }}
        />
      </Screen>
    );
  }

  const canCreate = snapshot?.trip.status !== TRIP_STATUS.CANCELLED;
  return (
    <Screen>
      <FlatList
        data={snapshot?.reservations ?? []}
        keyExtractor={(reservation) => String(reservation.id)}
        renderItem={({ item }) => (
          <ReservationCard
            reservation={item}
            routePoints={snapshot?.routePoints ?? []}
            onPress={() =>
              router.push({ pathname: '/reservations/[id]', params: { id: String(item.id) } })
            }
          />
        )}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          snapshot ? (
            <ListHeader
              error={error}
              onCreate={openCreateScreen}
              canCreate={canCreate}
              snapshot={snapshot}
            />
          ) : undefined
        }
        ListEmptyComponent={
          <StateView
            compact
            title="Aún no hay reservaciones"
            message={
              canCreate
                ? 'Registra la primera reservación para ocupar asientos en este viaje.'
                : 'Este viaje cancelado no tiene reservaciones registradas.'
            }
            actionLabel={canCreate ? 'Crear una reservación' : undefined}
            onAction={canCreate ? openCreateScreen : undefined}
          />
        }
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => void loadReservations()}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

function ListHeader({
  snapshot,
  error,
  canCreate,
  onCreate,
}: {
  snapshot: TripSnapshot;
  error: string | null;
  canCreate: boolean;
  onCreate: () => void;
}) {
  const { trip, occupiedSeats, availableSeats } = snapshot;
  return (
    <View style={styles.header}>
      {error ? <MessageBanner variant="error" message={`${error} Desliza para reintentar.`} /> : null}
      <View style={styles.heading}>
        <View style={styles.titleRow}>
          <Text style={styles.eyebrow}>RESERVACIONES DEL VIAJE</Text>
          <TripStatusBadge status={trip.status} />
        </View>
        <Text style={styles.title}>{trip.origin} → {trip.destination}</Text>
        <Text style={styles.subtitle}>
          {formatTravelDate(trip.travelDate)} · Salida {trip.departureTime} h
        </Text>
      </View>
      <SectionCard eyebrow="Capacidad" title="Disponibilidad actual">
        <View style={styles.metrics}>
          <Metric label="Ocupados" value={occupiedSeats} />
          <Metric label="Disponibles" value={availableSeats} />
          <Metric label="Capacidad" value={trip.capacity} />
        </View>
      </SectionCard>
      {canCreate ? (
        <AppButton label="+ Nueva reservación" onPress={onCreate} testID="create-reservation-button" />
      ) : (
        <MessageBanner message="Un viaje cancelado no puede recibir nuevas reservaciones." />
      )}
      <Text style={styles.count}>
        {snapshot.reservations.length} {snapshot.reservations.length === 1 ? 'reservación registrada' : 'reservaciones registradas'}
      </Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.lg, paddingBottom: spacing.sm },
  heading: { gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  eyebrow: { flex: 1, color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 27, fontWeight: '800', lineHeight: 34 },
  subtitle: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  metrics: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  metric: { flex: 1, alignItems: 'center', gap: spacing.xs },
  metricValue: { color: colors.primary, fontSize: 27, fontWeight: '800' },
  metricLabel: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
  count: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  separator: { height: spacing.lg },
});