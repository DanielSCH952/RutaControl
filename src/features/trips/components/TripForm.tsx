import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MessageBanner } from '@/components/feedback/MessageBanner';
import { AppButton } from '@/components/ui/AppButton';
import { SectionCard } from '@/components/ui/SectionCard';
import { ControlledInput } from '@/features/trips/components/ControlledInput';
import { getErrorMessage } from '@/features/trips/utils/trip-formatters';
import {
  tripFormSchema,
  type TripFormValues,
} from '@/features/trips/validators/trip-form.schema';
import { colors, spacing } from '@/theme/tokens';

type TripFormProps = {
  initialValues: TripFormValues;
  submitLabel: string;
  onSubmit: (values: TripFormValues) => Promise<void>;
  generalLocked?: boolean;
  occupiedSeats?: number;
};

export function TripForm({
  initialValues,
  submitLabel,
  onSubmit,
  generalLocked = false,
  occupiedSeats = 0,
}: TripFormProps) {
  const {
    control,
    handleSubmit,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TripFormValues>({
    resolver: zodResolver(tripFormSchema),
    defaultValues: initialValues,
    mode: 'onBlur',
  });
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'intermediatePoints',
  });

  const submit = handleSubmit(async (values) => {
    clearErrors('root.server');
    try {
      await onSubmit(values);
    } catch (error) {
      setError('root.server', {
        message: getErrorMessage(error, 'No se pudo guardar el viaje. Inténtalo de nuevo.'),
      });
    }
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          {errors.root?.server?.message ? (
            <MessageBanner variant="error" message={errors.root.server.message} />
          ) : null}
          {generalLocked ? (
            <MessageBanner
              message={`Hay ${occupiedSeats} asientos confirmados. Solo puedes modificar la capacidad, los contactos y las observaciones.`}
            />
          ) : null}

          <SectionCard eyebrow="Salida" title="Datos del viaje">
            <ControlledInput
              autoCapitalize="words"
              control={control}
              label="Origen"
              locked={generalLocked}
              name="origin"
              placeholder="Ej. San Juan Xiutetelco"
              testID="trip-origin-input"
            />
            <ControlledInput
              autoCapitalize="words"
              control={control}
              label="Destino"
              locked={generalLocked}
              name="destination"
              placeholder="Ej. Puebla"
              testID="trip-destination-input"
            />
            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <ControlledInput
                  control={control}
                  helper="AAAA-MM-DD"
                  label="Fecha"
                  locked={generalLocked}
                  name="travelDate"
                  placeholder="2026-12-15"
                  testID="trip-date-input"
                />
              </View>
              <View style={styles.column}>
                <ControlledInput
                  control={control}
                  helper="Formato de 24 horas"
                  label="Hora de salida"
                  locked={generalLocked}
                  name="departureTime"
                  placeholder="06:40"
                  testID="trip-time-input"
                />
              </View>
            </View>
            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <ControlledInput
                  control={control}
                  keyboardType="decimal-pad"
                  label="Precio por persona"
                  locked={generalLocked}
                  name="price"
                  placeholder="200.00"
                  testID="trip-price-input"
                />
              </View>
              <View style={styles.column}>
                <ControlledInput
                  control={control}
                  helper={generalLocked ? `Mínimo actual: ${occupiedSeats}` : undefined}
                  keyboardType="number-pad"
                  label="Capacidad"
                  name="capacity"
                  placeholder="15"
                  testID="trip-capacity-input"
                />
              </View>
            </View>
          </SectionCard>

          <SectionCard eyebrow="Recorrido" title="Puntos de la ruta">
            <Text style={styles.sectionDescription}>
              El origen y el destino usan los nombres indicados en los datos del viaje. Agrega sus
              referencias y los horarios estimados de paso.
            </Text>
            <ControlledInput
              autoCapitalize="sentences"
              control={control}
              label="Referencia del origen"
              locked={generalLocked}
              name="originReference"
              placeholder="Ej. Terminal central, andén 2"
            />
            {fields.map((field, index) => (
              <View key={field.id} style={styles.intermediatePoint}>
                <View style={styles.pointHeading}>
                  <Text style={styles.pointTitle}>Parada intermedia {index + 1}</Text>
                  {!generalLocked ? (
                    <AppButton
                      label="Quitar"
                      onPress={() => remove(index)}
                      variant="ghost"
                      testID={`remove-route-point-${index}`}
                    />
                  ) : null}
                </View>
                <ControlledInput
                  autoCapitalize="words"
                  control={control}
                  label="Nombre del punto"
                  locked={generalLocked}
                  name={`intermediatePoints.${index}.name`}
                  placeholder="Ej. Crucero de Tizapan"
                />
                <ControlledInput
                  autoCapitalize="sentences"
                  control={control}
                  label="Dirección o referencia"
                  locked={generalLocked}
                  name={`intermediatePoints.${index}.reference`}
                  placeholder="Ej. Frente a la plaza"
                />
                <ControlledInput
                  control={control}
                  helper="Debe respetar el orden del recorrido"
                  label="Hora estimada de paso"
                  locked={generalLocked}
                  name={`intermediatePoints.${index}.estimatedTime`}
                  placeholder="07:10"
                />
                {!generalLocked ? (
                  <View style={styles.orderActions}>
                    <AppButton
                      disabled={index === 0 || isSubmitting}
                      label="Subir"
                      onPress={() => move(index, index - 1)}
                      variant="secondary"
                      testID={`move-route-point-up-${index}`}
                    />
                    <AppButton
                      disabled={index === fields.length - 1 || isSubmitting}
                      label="Bajar"
                      onPress={() => move(index, index + 1)}
                      variant="secondary"
                      testID={`move-route-point-down-${index}`}
                    />
                  </View>
                ) : null}
              </View>
            ))}
            {!generalLocked ? (
              <AppButton
                disabled={isSubmitting}
                label="+ Agregar punto intermedio"
                onPress={() => append({ name: '', reference: '', estimatedTime: '' })}
                variant="secondary"
                testID="add-route-point"
              />
            ) : null}
            <ControlledInput
              autoCapitalize="sentences"
              control={control}
              label="Referencia del destino"
              locked={generalLocked}
              name="destinationReference"
              placeholder="Ej. Central de autobuses, entrada norte"
            />
            <ControlledInput
              control={control}
              helper="Hora estimada de llegada al destino"
              label="Hora estimada de llegada"
              locked={generalLocked}
              name="destinationTime"
              placeholder="09:30"
              testID="trip-destination-time-input"
            />
          </SectionCard>

          <SectionCard eyebrow="Opcional" title="Contacto y observaciones">
            <ControlledInput
              control={control}
              keyboardType="phone-pad"
              label="Teléfono de contacto 1"
              name="contactPhone1"
              placeholder="2310000000"
              testID="trip-phone-1-input"
            />
            <ControlledInput
              control={control}
              keyboardType="phone-pad"
              label="Teléfono de contacto 2"
              name="contactPhone2"
              placeholder="2310000000"
              testID="trip-phone-2-input"
            />
            <ControlledInput
              autoCapitalize="sentences"
              control={control}
              label="Observaciones"
              multiline
              name="notes"
              placeholder="Indicaciones generales para este viaje"
              testID="trip-notes-input"
            />
          </SectionCard>

          <AppButton
            disabled={isSubmitting}
            label={submitLabel}
            loading={isSubmitting}
            onPress={() => void submit()}
            testID="trip-form-submit"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
  twoColumns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  column: {
    flex: 1,
  },
  sectionDescription: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  intermediatePoint: {
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  pointHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  pointTitle: {
    flex: 1,
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  orderActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
