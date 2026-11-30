import {
  useController,
  type Control,
  type FieldPath,
} from 'react-hook-form';
import type { TextInputProps } from 'react-native';

import { FormInput } from '@/components/ui/FormInput';
import type { TripFormValues } from '@/features/trips/validators/trip-form.schema';

type ControlledInputProps = Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'> & {
  control: Control<TripFormValues>;
  name: FieldPath<TripFormValues>;
  label: string;
  helper?: string;
  locked?: boolean;
};

export function ControlledInput({
  control,
  name,
  label,
  helper,
  locked,
  ...inputProps
}: ControlledInputProps) {
  const { field, fieldState } = useController({ control, name });

  return (
    <FormInput
      {...inputProps}
      label={label}
      helper={helper}
      locked={locked}
      error={fieldState.error?.message}
      onBlur={field.onBlur}
      onChangeText={field.onChange}
      value={typeof field.value === 'string' ? field.value : ''}
    />
  );
}
