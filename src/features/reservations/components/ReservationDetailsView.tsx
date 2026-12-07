import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { MessageBanner } from '@/components/feedback/MessageBanner';
import { AppButton } from '@/components/ui/AppButton';
import { SectionCard } from '@/components/ui/SectionCard';
import type { Reservation } from '@/domain/entities/reservation';
import { ReservationStatusBadge } from '@/features/reservations/components/ReservationStatusBadge';
import {
  canShowReservationCancellation,
  formatReservationTimestamp,
  getReservationLocation,
} from '@/features/reservations/utils/reservation-formatters';
import type { TripSnapshot } from '@/features/trips/services/trip-data';
import { formatMoney, formatTravelDate } from '@/features/trips/utils/trip-formatters';
import { colors, spacing } from '@/theme/tokens';

type ReservationDetailsViewProps = {
  reservation: Reservation;
  tripSnapshot: TripSnapshot;
  error: string | null;
  cancelling: boolean;
  onShare: () => void;
  onCancel: () => void;
};

export function ReservationDetailsView({
  reservation,
  tripSnapshot,
  error,
  cancelling,
  onShare,
  onCancel,
}: ReservationDetailsViewProps) {
  const { trip, routePoints, availableSeats } = tripSnapshot;
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {error ? <MessageBanner variant="error" message={error} /> : null}
        <SectionCard>
          <View style={styles.heading}>
            <View style={styles.headingText}>
              <Text style={styles.eyebrow}>Reservación #{reservation.id}</Text>
              <Text style={styles.name}>{reservation.passengerName}</Text>
            </View>
            <ReservationStatusBadge status={reservation.status} />
          </View>
          <Text style={styles.created}>
            Registrada el {formatReservationTimestamp(reservation.createdAt)}
          </Text>
        </SectionCard>

        <SectionCard eyebrow="Viaje" title={`${trip.origin} → ${trip.destination}`}>
          <InfoRow label="Fecha" value={formatTravelDate(trip.travelDate)} />
          <InfoRow label="Salida general" value={`${trip.departureTime} h`} />
          <InfoRow label="Asientos disponibles" value={String(availableSeats)} />
        </SectionCard>

        <SectionCard eyebrow="Pasajero" title="Datos de la reservación">
          <InfoRow label="Teléfono" value={reservation.passengerPhone ?? 'No registrado'} />
          <InfoRow
            label="Asientos"
            value={`${reservation.seatCount} ${reservation.seatCount === 1 ? 'asiento' : 'asientos'}`}
          />
          <InfoRow label="Abordaje" value={`${reservation.boardingTime} h`} />
          <InfoRow label="Precio por persona" value={formatMoney(reservation.pricePerPerson)} />
          <InfoRow
            label="Total acordado"
            value={formatMoney(reservation.pricePerPerson * reservation.seatCount)}
          />
        </SectionCard>

        <SectionCard eyebrow="Recorrido" title="Ascenso y descenso">
          <View style={styles.location}>
            <Text style={styles.locationLabel}>Lugar de ascenso</Text>
            <Text style={styles.locationValue}>
              {getReservationLocation(
                reservation.boardingPointId,
                reservation.boardingCustom,
                routePoints,
              )}
            </Text>
          </View>
          <View style={styles.location}>
            <Text style={styles.locationLabel}>Lugar de descenso</Text>
            <Text style={styles.locationValue}>
              {getReservationLocation(
                reservation.dropoffPointId,
                reservation.dropoffCustom,
                routePoints,
              )}
            </Text>
          </View>
        </SectionCard>

        <SectionCard eyebrow="Opcional" title="Observaciones">
          <Text style={styles.notes}>{reservation.notes ?? 'Sin observaciones.'}</Text>
        </SectionCard>

        <AppButton
          label="Compartir reservación"
          onPress={onShare}
          variant="secondary"
          testID="share-reservation-button"
        />

        {canShowReservationCancellation(reservation) ? (
          <AppButton
            disabled={cancelling}
            label="Cancelar reservación"
            loading={cancelling}
            onPress={onCancel}
            variant="danger"
            testID="cancel-reservation-button"
          />
        ) : (
          <MessageBanner message="Esta reservación está cancelada y sus asientos ya no ocupan capacidad." />
        )}
      </View>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: spacing.lg },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  headingText: { flex: 1, gap: spacing.xs },
  eyebrow: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  name: { color: colors.text, fontSize: 25, fontWeight: '800', lineHeight: 32 },
  created: { color: colors.textMuted, fontSize: 13 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  infoLabel: { color: colors.textMuted, fontSize: 14 },
  infoValue: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'right' },
  location: { gap: spacing.xs },
  locationLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  locationValue: { color: colors.text, fontSize: 16, lineHeight: 24 },
  notes: { color: colors.text, fontSize: 15, lineHeight: 23 },
});