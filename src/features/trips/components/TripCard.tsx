import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TripStatusBadge } from '@/features/trips/components/TripStatusBadge';
import type { TripListEntry } from '@/features/trips/services/trip-data';
import { formatMoney, formatTravelDate } from '@/features/trips/utils/trip-formatters';
import { cardShadow, colors, radii, spacing } from '@/theme/tokens';

type TripCardProps = {
  entry: TripListEntry;
  onPress: () => void;
};

export function TripCard({ entry, onPress }: TripCardProps) {
  const { trip, occupiedSeats, availableSeats } = entry;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${trip.origin} a ${trip.destination}, ${formatTravelDate(trip.travelDate)}`}
      onPress={onPress}
      testID={`trip-card-${trip.id}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <Text style={styles.date}>{formatTravelDate(trip.travelDate)}</Text>
        <TripStatusBadge status={trip.status} />
      </View>
      <View style={styles.routeRow}>
        <Text style={styles.route}>{trip.origin}</Text>
        <Text style={styles.arrow}>→</Text>
        <Text style={[styles.route, styles.destination]}>{trip.destination}</Text>
      </View>
      <Text style={styles.departure}>Salida general · {trip.departureTime} h</Text>
      <View style={styles.divider} />
      <View style={styles.metrics}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Precio</Text>
          <Text style={styles.metricValue}>{formatMoney(trip.pricePerPerson)}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Ocupación</Text>
          <Text style={styles.metricValue}>
            {occupiedSeats}/{trip.capacity}
          </Text>
        </View>
        <View style={[styles.metric, styles.availability]}>
          <Text style={styles.metricLabel}>Disponibles</Text>
          <Text style={[styles.metricValue, styles.availableValue]}>
            {availableSeats} {availableSeats === 1 ? 'asiento' : 'asientos'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...cardShadow,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.995 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  date: {
    flex: 1,
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  route: {
    flex: 1,
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 27,
  },
  destination: {
    textAlign: 'right',
  },
  arrow: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: '700',
  },
  departure: {
    color: colors.textMuted,
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metric: {
    minWidth: 70,
    gap: spacing.xs,
  },
  availability: {
    flex: 1,
    alignItems: 'flex-end',
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metricValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  availableValue: {
    color: colors.primary,
  },
});
