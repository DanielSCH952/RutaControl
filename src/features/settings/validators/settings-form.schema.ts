import { z } from 'zod';

export const settingsFormSchema = z.object({
  defaultCapacity: z
    .string()
    .regex(/^\d+$/, 'La capacidad debe ser un número entero.')
    .refine(
      (value) => Number(value) > 0 && Number.isSafeInteger(Number(value)),
      'La capacidad debe ser un número entero mayor que cero.',
    ),
  defaultContactPhone1: z.string().trim(),
  defaultContactPhone2: z.string().trim(),
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;