import { z } from 'zod';

import { priceInputToCents } from '@/features/trips/utils/trip-formatters';

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const requiredText = (label: string) => z.string().trim().min(1, `${label} es obligatorio.`);
const timeField = (label: string) =>
  z
    .string()
    .regex(TIME_PATTERN, `${label} debe tener el formato HH:mm de 24 horas.`);

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const intermediatePointSchema = z.object({
  id: z.number().int().positive().optional(),
  name: requiredText('El nombre del punto'),
  reference: requiredText('La referencia del punto'),
  estimatedTime: timeField('La hora estimada'),
});

export const tripFormSchema = z
  .object({
    origin: requiredText('El origen'),
    destination: requiredText('El destino'),
    travelDate: z
      .string()
      .refine(isValidDate, 'La fecha debe tener el formato YYYY-MM-DD y ser válida.'),
    departureTime: timeField('La hora de salida'),
    price: z
      .string()
      .regex(/^\d+(?:[.,]\d{1,2})?$/, 'Ingresa un precio válido con hasta dos decimales.')
      .refine(
        (value) => Number.isSafeInteger(priceInputToCents(value)),
        'El precio es demasiado grande.',
      ),
    capacity: z
      .string()
      .regex(/^\d+$/, 'La capacidad debe ser un número entero.')
      .refine(
        (value) => Number(value) > 0 && Number.isSafeInteger(Number(value)),
        'La capacidad debe ser un número entero mayor que cero.',
      ),
    contactPhone1: z.string().trim(),
    contactPhone2: z.string().trim(),
    notes: z.string().trim(),
    originReference: requiredText('La referencia del origen'),
    destinationReference: requiredText('La referencia del destino'),
    destinationTime: timeField('La hora estimada de llegada'),
    originPointId: z.number().int().positive().optional(),
    destinationPointId: z.number().int().positive().optional(),
    intermediatePoints: z.array(intermediatePointSchema),
  })
  .superRefine((values, context) => {
    let previousTime = values.departureTime;

    values.intermediatePoints.forEach((point, index) => {
      if (TIME_PATTERN.test(previousTime) && TIME_PATTERN.test(point.estimatedTime)) {
        if (point.estimatedTime < previousTime) {
          context.addIssue({
            code: 'custom',
            path: ['intermediatePoints', index, 'estimatedTime'],
            message: 'Debe ser igual o posterior al horario del punto anterior.',
          });
        }
      }
      previousTime = point.estimatedTime;
    });

    if (
      TIME_PATTERN.test(previousTime) &&
      TIME_PATTERN.test(values.destinationTime) &&
      values.destinationTime < previousTime
    ) {
      context.addIssue({
        code: 'custom',
        path: ['destinationTime'],
        message: 'Debe ser igual o posterior al horario del punto anterior.',
      });
    }
  });

export type TripFormValues = z.infer<typeof tripFormSchema>;
export type IntermediatePointFormValues = z.infer<typeof intermediatePointSchema>;
