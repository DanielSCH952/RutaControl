import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm, useWatch } from 'react-hook-form';
import { useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MessageBanner } from '@/components/feedback/MessageBanner';
import { AppButton } from '@/components/ui/AppButton';
import { SectionCard } from '@/components/ui/SectionCard';
import { ReservationControlledInput } from '@/features/reservations/components/ReservationControlledInput';
import { ReservationLocationField } from '@/features/reservations/components/ReservationLocationField';
import type { ReservationFormValues } from '@/features/reservations/validators/reservation-form.schema';
import { reservationFormSchema } from '@/features/reservations/validators/reservation-form.schema';
import type { TripSnapshot } from '@/features/trips/services/trip-data';
import { formatMoney, formatTravelDate, getErrorMessage } from '@/features/trips/utils/trip-formatters';
import { colors, radii, spacing } from '@/theme/tokens';

type ReservationFormProps = {
  initialValues: ReservationFormValues;
  tripSnapshot: TripSnapshot;
  onSubmit: (values: ReservationFormValues) => Promise<void>;
};

export function ReservationForm({ initialValues, tripSnapshot, onSubmit }: ReservationFormProps) {
  const {
    control,
    handleSubmit,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationFormSchema),
    defaultValues: initialValues,
    mode: 'onBlur',
  });
  const boardingMode = useWatch({ control, name: 'boardingMode' });
  const dropoffMode = useWatch({ control, name: 'dropoffMode' });
  const { field: confirmationField, fieldState: confirmationState } = useController({
    control,
    name: 'customLocationsConfirmed',
  });
  const hasCustomLocation = boardingMode === 'custom' || dropoffMode === 'custom';
  const submissionInProgress = useRef(false);
  const { trip, routePoints, availableSeats } = tripSnapshot;

  const submit = handleSubmit(async (values) => {
    clearErrors('root.server');
    try {
      await onSubmit(values);
    } catch (error) {
      setError('root.server', {
        message: getErrorMessage(error, 'No se pudo guardar la reservación. Inténtalo de nuevo.'),
      });
    }
  });

  const submitOnce = () => {
    if (submissionInProgress.current) {
      return;
    }
    submissionInProgress.current = true;
    void submit().finally(() => {
      submissionInProgress.current = false;
    });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          {errors.root?.server?.message ? (
            <MessageBanner variant="error" message={errors.root.server.message} />
          ) : null}
          <SectionCard eyebrow="Viaje" title={`${trip.origin} → ${trip.destination}`}>
            <Text style={styles.tripMeta}>
              {formatTravelDate(trip.travelDate)} · Salida {trip.departureTime} h
            </Text>
            <View style={styles.availability}>
              <Text style={styles.availabilityValue}>{availableSeats}</Text>
              <Text style={styles.availabilityLabel}>
                {availableSeats === 1 ? 'asiento disponible' : 'asientos disponibles'}
              </Text>
            </View>
            <Text style={styles.muted}>Precio base del viaje: {formatMoney(trip.pricePerPerson)}</Text>
          </SectionCard>

          <SectionCard eyebrow="Pasajero" title="Datos generales">
            <ReservationControlledInput
              autoCapitalize="words"
              control={control}
              label="Nombre del pasajero"
              name="passengerName"
              placeholder="Ej. Ana Pérez"
              testID="reservation-passenger-input"
            />
            <ReservationControlledInput
              control={control}
              keyboardType="phone-pad"
              label="Teléfono (opcional)"
              name="passengerPhone"
              placeholder="2310000000"
              testID="reservation-phone-input"
            />
            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <ReservationControlledInput
                  control={control}
                  keyboardType="number-pad"
                  label="Asientos"
                  name="seatCount"
                  placeholder="1"
                  testID="reservation-seats-input"
                />
              </View>
              <View style={styles.column}>
                <ReservationControlledInput
                  control={control}
                  keyboardType="decimal-pad"
                  label="Precio por persona"
                  name="price"
                  placeholder="200.00"
                  testID="reservation-price-input"
                />
              </View>
            </View>
          </SectionCard>

          <SectionCard eyebrow="Recorrido" title="Ascenso y descenso">
            {routePoints.length === 0 ? (
              <MessageBanner message="Este viaje no tiene puntos oficiales. Ingresa ubicaciones personalizadas y confirma su viabilidad." />
            ) : null}
            <ReservationLocationField
              control={control}
              label="Lugar de ascenso"
              prefix="boarding"
              routePoints={routePoints}
            />
            <ReservationLocationField
              control={control}
              label="Lugar de descenso"
              prefix="dropoff"
              routePoints={routePoints}
            />
            <ReservationControlledInput
              control={control}
              helper="Formato de 24 horas"
              label="Hora de abordaje"
              name="boardingTime"
              placeholder="06:40"
              testID="reservation-boarding-time-input"
            />
            {hasCustomLocation ? (
              <View style={styles.confirmationContainer}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: confirmationField.value }}
                  onPress={() => confirmationField.onChange(!confirmationField.value)}
                  style={styles.confirmation}
                  testID="custom-locations-confirmation">
                  <View style={[styles.checkbox, confirmationField.value && styles.checkboxChecked]}>
                    {confirmationField.value ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                  <Text style={styles.confirmationText}>
                    Confirmo que revisé las ubicaciones personalizadas y el recorrido es viable.
                  </Text>
                </Pressable>
                {confirmationState.error?.message ? (
                  <Text style={styles.error}>{confirmationState.error.message}</Text>
                ) : null}
              </View>
            ) : null}
          </SectionCard>

          <SectionCard eyebrow="Opcional" title="Observaciones">
            <ReservationControlledInput
              autoCapitalize="sentences"
              control={control}
              label="Observaciones"
              multiline
              name="notes"
              placeholder="Indicaciones para esta reservación"
              testID="reservation-notes-input"
            />
          </SectionCard>

          <AppButton
            disabled={isSubmitting}
            label="Crear reservación"
            loading={isSubmitting}
            onPress={submitOnce}
            testID="reservation-form-submit"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: spacing.lg },
  tripMeta: { color: colors.text, fontSize: 15, lineHeight: 22 },
  availability: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  availabilityValue: { color: colors.primary, fontSize: 30, fontWeight: '800' },
  availabilityLabel: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 13 },
  twoColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  column: { flex: 1 },
  confirmationContainer: { gap: spacing.xs },
  confirmation: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  checkbox: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  checkboxChecked: { backgroundColor: colors.primary },
  checkmark: { color: colors.onPrimary, fontSize: 17, fontWeight: '800' },
  confirmationText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 21 },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
});