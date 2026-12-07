import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { MessageBanner } from '@/components/feedback/MessageBanner';
import { AppButton } from '@/components/ui/AppButton';
import { SectionCard } from '@/components/ui/SectionCard';
import { RouteTimeline } from '@/features/trips/components/RouteTimeline';
import { TripStatusBadge } from '@/features/trips/components/TripStatusBadge';
import type { TripSnapshot } from '@/features/trips/services/trip-data';
import { getTripActions } from '@/features/trips/utils/trip-availability';
import { formatMoney, formatTravelDate } from '@/features/trips/utils/trip-formatters';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';
import { TRIP_STATUS } from '@/domain/enums/trip-status';
import { colors, spacing } from '@/theme/tokens';

type TripDetailsViewProps = {
  snapshot: TripSnapshot;
  error: string | null;
  pendingAction: 'complete' | 'cancel' | null;
  onEdit: () => void;
  onReservations: () => void;
  onShareList: () => void;
  onComplete: () => void;
  onCancel: () => void;
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function TripDetailsView({
  snapshot,
  error,
  pendingAction,
  onEdit,
  onReservations,
  onShareList,
  onComplete,
  onCancel,
}: TripDetailsViewProps) {
  const { trip, routePoints, occupiedSeats, availableSeats } = snapshot;
  const actions = getTripActions(trip, occupiedSeats);
  const isScheduled = trip.status === TRIP_STATUS.SCHEDULED;
  const hasConfirmedReservations = snapshot.reservations.some(
    (reservation) => reservation.status === RESERVATION_STATUS.CONFIRMED,
  );

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {error ? <MessageBanner variant="error" message={error} /> : null}

        <SectionCard>
          <View style={styles.heroTop}>
            <Text style={styles.date}>{formatTravelDate(trip.travelDate)}</Text>
            <TripStatusBadge status={trip.status} />
          </View>
          <View style={styles.routeHeading}>
            <Text style={styles.origin}>{trip.origin}</Text>
            <Text style={styles.arrow}>→</Text>
            <Text style={styles.destination}>{trip.destination}</Text>
          </View>
          <Text style={styles.departure}>Salida general a las {trip.departureTime} h</Text>
          <View style={styles.heroMetrics}>
            <View>
              <Text style={styles.metricLabel}>Precio por persona</Text>
              <Text style={styles.price}>{formatMoney(trip.pricePerPerson)}</Text>
            </View>
            <View style={styles.capacityMetric}>
              <Text style={styles.metricLabel}>Capacidad</Text>
              <Text style={styles.capacity}>{trip.capacity} asientos</Text>
            </View>
          </View>
        </SectionCard>

        <SectionCard eyebrow="Capacidad" title="Disponibilidad">
          <InfoRow
            label={isScheduled ? 'Asientos ocupados' : 'Asientos confirmados al cierre'}
            value={String(isScheduled ? occupiedSeats : trip.historySeatCount)}
          />
          <InfoRow label="Capacidad total" value={String(trip.capacity)} />
          {isScheduled ? (
            <InfoRow
              label="Asientos disponibles"
              value={`${availableSeats} ${availableSeats === 1 ? 'asiento' : 'asientos'}`}
            />
          ) : (
            <Text style={styles.mutedText}>
              La disponibilidad operativa solo se muestra para viajes programados.
            </Text>
          )}
        </SectionCard>

        <SectionCard eyebrow="Pasajeros" title="Reservaciones">
          <Text style={styles.mutedText}>
            Consulta los pasajeros, registra nuevas reservaciones y gestiona su estado.
          </Text>
          <AppButton
            label="Gestionar reservaciones"
            onPress={onReservations}
            testID="trip-reservations-button"
          />
          {hasConfirmedReservations ? (
            <AppButton
              label="Compartir lista de reservaciones"
              onPress={onShareList}
              variant="secondary"
              testID="share-trip-list-button"
            />
          ) : null}
        </SectionCard>

        <SectionCard eyebrow="Recorrido" title="Ruta y horarios estimados">
          {routePoints.length > 0 ? (
            <RouteTimeline points={routePoints} />
          ) : (
            <Text style={styles.mutedText}>
              Este viaje todavía no tiene puntos de ruta guardados.
              {actions.canEdit ? ' Puedes completarlos desde la edición.' : ''}
            </Text>
          )}
        </SectionCard>

        <SectionCard eyebrow="Información adicional" title="Contacto y notas">
          <InfoRow label="Teléfono 1" value={trip.contactPhone1 ?? 'No registrado'} />
          <InfoRow label="Teléfono 2" value={trip.contactPhone2 ?? 'No registrado'} />
          <View style={styles.notes}>
            <Text style={styles.infoLabel}>Observaciones</Text>
            <Text style={styles.notesText}>{trip.notes ?? 'Sin observaciones.'}</Text>
          </View>
        </SectionCard>

        {isScheduled ? (
          <SectionCard eyebrow="Gestión" title="Acciones del viaje">
            <AppButton
              disabled={pendingAction !== null}
              label="Editar viaje"
              onPress={onEdit}
              variant="secondary"
              testID="edit-trip-button"
            />
            <AppButton
              disabled={pendingAction !== null}
              label="Marcar como finalizado"
              loading={pendingAction === 'complete'}
              onPress={onComplete}
              testID="complete-trip-button"
            />
            {actions.canCancel ? (
              <AppButton
                disabled={pendingAction !== null}
                label="Cancelar viaje"
                loading={pendingAction === 'cancel'}
                onPress={onCancel}
                variant="danger"
                testID="cancel-trip-button"
              />
            ) : (
              <Text style={styles.cancellationNote}>
                Para cancelar este viaje primero deben cancelarse sus reservaciones confirmadas.
              </Text>
            )}
          </SectionCard>
        ) : (
          <MessageBanner message="Este viaje se conserva para consulta y no admite más cambios." />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  date: {
    flex: 1,
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  routeHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  origin: {
    flex: 1,
    color: colors.text,
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 32,
  },
  destination: {
    flex: 1,
    color: colors.text,
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 32,
    textAlign: 'right',
  },
  arrow: {
    color: colors.accent,
    fontSize: 25,
  },
  departure: {
    color: colors.textMuted,
    fontSize: 15,
  },
  heroMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  capacityMetric: {
    alignItems: 'flex-end',
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  price: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  capacity: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  infoLabel: {
    color: colors.textMuted,
    fontSize: 14,
  },
  infoValue: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
  },
  mutedText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  notes: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  notesText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 23,
  },
  cancellationNote: {
    color: colors.warning,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});
