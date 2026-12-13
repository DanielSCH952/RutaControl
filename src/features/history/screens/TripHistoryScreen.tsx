import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { StateView } from '@/components/feedback/StateView';
import { Screen } from '@/components/layout/Screen';
import { SectionCard } from '@/components/ui/SectionCard';
import type { TripHistorySummary } from '@/domain/entities/trip-history';
import { TripStatusBadge } from '@/features/trips/components/TripStatusBadge';
import {
  formatMoney,
  formatTravelDate,
  getErrorMessage,
} from '@/features/trips/utils/trip-formatters';
import { getAppUseCases } from '@/infrastructure/app-use-cases';
import { colors, spacing } from '@/theme/tokens';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; entries: TripHistorySummary[] };

export function TripHistoryScreen() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = useCallback(async () => {
    setRefreshing(true);
    try {
      const useCases = await getAppUseCases();
      const entries = await useCases.getTripHistory.execute();
      setLoadState({ status: 'ready', entries });
    } catch (loadError) {
      setLoadState({
        status: 'error',
        message: getErrorMessage(loadError, 'No se pudo consultar el historial.'),
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadHistory();
    }, [loadHistory]),
  );

  if (loadState.status === 'loading') {
    return (
      <Screen>
        <StateView
          variant="loading"
          title="Cargando el historial"
          message="Consultando los viajes finalizados y cancelados…"
        />
      </Screen>
    );
  }

  if (loadState.status === 'error') {
    return (
      <Screen>
        <StateView
          variant="error"
          title="No se pudo cargar el historial"
          message={loadState.message}
          actionLabel="Reintentar"
          onAction={() => void loadHistory()}
        />
      </Screen>
    );
  }

  const entries = loadState.entries;
  const tripCount = entries.length;

  return (
    <Screen>
      <FlatList
        data={entries}
        keyExtractor={(entry) => String(entry.tripId)}
        renderItem={({ item }) => (
          <HistoryCard
            entry={item}
            onPress={() =>
              router.push({ pathname: '/trips/[id]', params: { id: String(item.tripId) } })
            }
          />
        )}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.heading}>
            <Text style={styles.eyebrow}>HISTORIAL</Text>
            <Text style={styles.title}>Viajes anteriores</Text>
            <Text style={styles.subtitle}>
              {tripCount === 0
                ? 'Los viajes finalizados y cancelados se conservarán aquí.'
                : `${tripCount} ${tripCount === 1 ? 'viaje conservado' : 'viajes conservados'}`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <StateView
            compact
            title="Todavía no hay historial"
            message="Cuando finalices o canceles un viaje, su resumen quedará disponible en esta sección."
          />
        }
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => void loadHistory()}
            refreshing={refreshing}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

function HistoryCard({
  entry,
  onPress,
}: {
  entry: TripHistorySummary;
  onPress: () => void;
}) {
  return (
    <SectionCard>
      <View style={styles.cardHeading}>
        <View style={styles.cardHeadingText}>
          <Text style={styles.cardDate}>{formatTravelDate(entry.travelDate)}</Text>
          <Text style={styles.cardRoute}>
            {entry.origin} → {entry.destination}
          </Text>
        </View>
        <TripStatusBadge status={entry.status} />
      </View>
      <View style={styles.metrics}>
        <Metric label="Precio" value={formatMoney(entry.pricePerPerson)} />
        <Metric label="Reservaciones" value={String(entry.confirmedReservationCount)} />
        <Metric label="Asientos" value={String(entry.confirmedSeatCount)} />
        <Metric label="Capacidad" value={String(entry.capacity)} />
      </View>
      <Text style={styles.snapshot}>
        {entry.snapshotAt
          ? `Resumen conservado desde el ${formatTravelDate(entry.snapshotAt.slice(0, 10))}.`
          : 'Resumen calculado con las reservaciones conservadas.'}
      </Text>
      <AppButton label="Ver detalle" onPress={onPress} variant="secondary" />
    </SectionCard>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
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
  heading: {
    gap: spacing.xs,
    paddingTop: spacing.md,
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
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cardHeadingText: {
    flex: 1,
    gap: spacing.xs,
  },
  cardDate: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardRoute: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 29,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metric: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  metricValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  snapshot: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
});