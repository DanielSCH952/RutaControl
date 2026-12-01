import { useController, type Control, type FieldPath } from 'react-hook-form';
import type { TextInputProps } from 'react-native';

import { FormInput } from '@/components/ui/FormInput';
import type { ReservationFormValues } from '@/features/reservations/validators/reservation-form.schema';

type ReservationControlledInputProps = Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'> & {
  control: Control<ReservationFormValues>;
  name: FieldPath<ReservationFormValues>;
  label: string;
  helper?: string;
};

export function ReservationControlledInput({
  control,
  name,
  label,
  helper,
  ...inputProps
}: ReservationControlledInputProps) {
  const { field, fieldState } = useController({ control, name });
  return (
    <FormInput
      {...inputProps}
      label={label}
      helper={helper}
      error={fieldState.error?.message}
      onBlur={field.onBlur}
      onChangeText={field.onChange}
      value={typeof field.value === 'string' ? field.value : ''}
    />
  );
}