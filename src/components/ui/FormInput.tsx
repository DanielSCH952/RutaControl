import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

type FormInputProps = TextInputProps & {
  label: string;
  error?: string;
  helper?: string;
  locked?: boolean;
};

export function FormInput({
  label,
  error,
  helper,
  locked = false,
  editable = true,
  multiline,
  ...inputProps
}: FormInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        editable={editable && !locked}
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          multiline && styles.multiline,
          locked && styles.locked,
          error && styles.invalid,
        ]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  multiline: {
    minHeight: 104,
    textAlignVertical: 'top',
  },
  locked: {
    backgroundColor: colors.surfaceMuted,
    color: colors.textMuted,
  },
  invalid: {
    borderColor: colors.danger,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
  },
  helper: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
});
