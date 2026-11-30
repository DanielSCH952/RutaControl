import { StyleSheet, Text, View } from 'react-native';

import type { TripStatus } from '@/domain/enums/trip-status';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { formatTripStatus } from '@/features/trips/utils/trip-formatters';
import { colors, radii, spacing } from '@/theme/tokens';

export function TripStatusBadge({ status }: { status: TripStatus }) {
  return (
    <View
      style={[
        styles.badge,
        status === TRIP_STATUS.COMPLETED && styles.completed,
        status === TRIP_STATUS.CANCELLED && styles.cancelled,
      ]}>
      <View style={styles.dot} />
      <Text style={styles.label}>{formatTripStatus(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  completed: {
    backgroundColor: colors.successBackground,
  },
  cancelled: {
    backgroundColor: colors.dangerBackground,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  label: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
});
