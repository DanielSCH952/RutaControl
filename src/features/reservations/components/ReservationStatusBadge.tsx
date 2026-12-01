import { StyleSheet, Text, View } from 'react-native';

import { RESERVATION_STATUS, type ReservationStatus } from '@/domain/enums/reservation-status';
import { formatReservationStatus } from '@/features/reservations/utils/reservation-formatters';
import { colors, radii, spacing } from '@/theme/tokens';

export function ReservationStatusBadge({ status }: { status: ReservationStatus }) {
  const confirmed = status === RESERVATION_STATUS.CONFIRMED;
  return (
    <View style={[styles.badge, confirmed ? styles.confirmed : styles.cancelled]}>
      <Text style={[styles.label, confirmed ? styles.confirmedLabel : styles.cancelledLabel]}>
        {formatReservationStatus(status)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  confirmed: { backgroundColor: colors.successBackground },
  cancelled: { backgroundColor: colors.dangerBackground },
  label: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  confirmedLabel: { color: colors.success },
  cancelledLabel: { color: colors.danger },
});