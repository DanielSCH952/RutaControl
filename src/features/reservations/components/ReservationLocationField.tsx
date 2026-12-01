import { useController, type Control } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FormInput } from '@/components/ui/FormInput';
import type { RoutePoint } from '@/domain/entities/route-point';
import type { ReservationFormValues } from '@/features/reservations/validators/reservation-form.schema';
import { colors, radii, spacing } from '@/theme/tokens';

type ReservationLocationFieldProps = {
  control: Control<ReservationFormValues>;
  label: string;
  prefix: 'boarding' | 'dropoff';
  routePoints: RoutePoint[];
};

export function ReservationLocationField({
  control,
  label,
  prefix,
  routePoints,
}: ReservationLocationFieldProps) {
  const modeName = `${prefix}Mode` as const;
  const pointIdName = `${prefix}PointId` as const;
  const customName = `${prefix}Custom` as const;
  const { field: modeField } = useController({ control, name: modeName });
  const { field: pointField, fieldState: pointState } = useController({
    control,
    name: pointIdName,
  });
  const { field: customField, fieldState: customState } = useController({
    control,
    name: customName,
  });
  const mode = modeField.value;
  const pointId = pointField.value;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.modeSelector}>
        {routePoints.length > 0 ? (
          <Choice
            label="Punto oficial"
            onPress={modeField.onChange.bind(null, 'official')}
            selected={mode === 'official'}
            testID={`${prefix}-official-mode`}
          />
        ) : null}
        <Choice
          label="Personalizada"
          onPress={modeField.onChange.bind(null, 'custom')}
          selected={mode === 'custom'}
          testID={`${prefix}-custom-mode`}
        />
      </View>
      {mode === 'official' ? (
        <View style={styles.points}>
          {routePoints.map((point) => (
            <Choice
              key={point.id}
              label={`${point.position}. ${point.name} · ${point.estimatedTime} h`}
              onPress={pointField.onChange.bind(null, String(point.id))}
              selected={pointId === String(point.id)}
              testID={`${prefix}-point-${point.id}`}
            />
          ))}
          {pointState.error?.message ? (
            <Text style={styles.error}>{pointState.error.message}</Text>
          ) : null}
        </View>
      ) : (
        <FormInput
          autoCapitalize="sentences"
          error={customState.error?.message}
          helper="Esta ubicación solo se guardará en la reservación; no modificará la ruta oficial."
          label={`Ubicación personalizada de ${prefix === 'boarding' ? 'ascenso' : 'descenso'}`}
          onBlur={customField.onBlur}
          onChangeText={customField.onChange}
          placeholder="Ej. Frente a la plaza municipal"
          testID={`${prefix}-custom-input`}
          value={customField.value}
        />
      )}
    </View>
  );
}

type ChoiceProps = {
  label: string;
  onPress: () => void;
  selected: boolean;
  testID: string;
};

function Choice({ label, onPress, selected, testID }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        pressed && styles.pressed,
      ]}
      testID={testID}>
      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { color: colors.text, fontSize: 14, fontWeight: '700' },
  modeSelector: { flexDirection: 'row', gap: spacing.sm },
  points: { gap: spacing.sm },
  choice: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  choiceSelected: { borderColor: colors.primary, backgroundColor: colors.surfaceMuted },
  choiceLabel: { color: colors.text, fontSize: 14, lineHeight: 20 },
  choiceLabelSelected: { color: colors.primary, fontWeight: '800' },
  pressed: { opacity: 0.72 },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
});