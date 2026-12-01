import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { SectionCard } from '@/components/ui/SectionCard';
import type { Reservation } from '@/domain/entities/reservation';
import type { RoutePoint } from '@/domain/entities/route-point';
import { ReservationStatusBadge } from '@/features/reservations/components/ReservationStatusBadge';
import {
  formatReservationTimestamp,
  getReservationLocation,
} from '@/features/reservations/utils/reservation-formatters';
import { formatMoney } from '@/features/trips/utils/trip-formatters';
import { colors, spacing } from '@/theme/tokens';

type ReservationCardProps = {
  reservation: Reservation;
  routePoints: RoutePoint[];
  onPress: () => void;
};

export function ReservationCard({ reservation, routePoints, onPress }: ReservationCardProps) {
  return (
    <SectionCard>
      <View style={styles.heading}>
        <View style={styles.passenger}>
          <Text style={styles.name}>{reservation.passengerName}</Text>
          <Text style={styles.meta}>Reservación #{reservation.id}</Text>
        </View>
        <ReservationStatusBadge status={reservation.status} />
      </View>
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          {reservation.seatCount} {reservation.seatCount === 1 ? 'asiento' : 'asientos'}
        </Text>
        <Text style={styles.summaryText}>Abordaje {reservation.boardingTime} h</Text>
        <Text style={styles.price}>{formatMoney(reservation.pricePerPerson)} c/u</Text>
      </View>
      <View style={styles.location}>
        <Text style={styles.locationLabel}>Ascenso</Text>
        <Text style={styles.locationValue}>
          {getReservationLocation(
            reservation.boardingPointId,
            reservation.boardingCustom,
            routePoints,
          )}
        </Text>
      </View>
      <View style={styles.location}>
        <Text style={styles.locationLabel}>Descenso</Text>
        <Text style={styles.locationValue}>
          {getReservationLocation(
            reservation.dropoffPointId,
            reservation.dropoffCustom,
            routePoints,
          )}
        </Text>
      </View>
      <Text style={styles.created}>Registrada: {formatReservationTimestamp(reservation.createdAt)}</Text>
      <AppButton
        label="Ver detalle"
        onPress={onPress}
        variant="secondary"
        testID={`open-reservation-${reservation.id}`}
      />
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  passenger: { flex: 1, gap: spacing.xs },
  name: { color: colors.text, fontSize: 20, fontWeight: '800' },
  meta: { color: colors.textMuted, fontSize: 12 },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  summaryText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  price: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  location: { gap: spacing.xs },
  locationLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  locationValue: { color: colors.text, fontSize: 15, lineHeight: 22 },
  created: { color: colors.textMuted, fontSize: 12 },
});