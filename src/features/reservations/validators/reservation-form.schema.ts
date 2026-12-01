import { z } from 'zod';

import { priceInputToCents } from '@/features/trips/utils/trip-formatters';

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const locationModeSchema = z.enum(['official', 'custom']);

export const reservationFormSchema = z
  .object({
    passengerName: z.string().trim().min(1, 'El nombre del pasajero es obligatorio.'),
    passengerPhone: z.string().trim(),
    boardingMode: locationModeSchema,
    boardingPointId: z.string(),
    boardingCustom: z.string().trim(),
    dropoffMode: locationModeSchema,
    dropoffPointId: z.string(),
    dropoffCustom: z.string().trim(),
    boardingTime: z
      .string()
      .regex(TIME_PATTERN, 'La hora de abordaje debe tener el formato HH:mm de 24 horas.'),
    seatCount: z
      .string()
      .regex(/^\d+$/, 'La cantidad de asientos debe ser un número entero.')
      .refine(
        (value) => Number(value) > 0 && Number.isSafeInteger(Number(value)),
        'La cantidad de asientos debe ser un número entero mayor que cero.',
      ),
    price: z
      .string()
      .regex(/^\d+(?:[.,]\d{1,2})?$/, 'Ingresa un precio válido con hasta dos decimales.')
      .refine(
        (value) => Number.isSafeInteger(priceInputToCents(value)),
        'El precio es demasiado grande.',
      ),
    notes: z.string().trim(),
    customLocationsConfirmed: z.boolean(),
  })
  .superRefine((values, context) => {
    validateLocation(values.boardingMode, values.boardingPointId, values.boardingCustom, 'boarding', context);
    validateLocation(values.dropoffMode, values.dropoffPointId, values.dropoffCustom, 'dropoff', context);

    if (
      (values.boardingMode === 'custom' || values.dropoffMode === 'custom') &&
      !values.customLocationsConfirmed
    ) {
      context.addIssue({
        code: 'custom',
        path: ['customLocationsConfirmed'],
        message: 'Confirma que las ubicaciones personalizadas son viables.',
      });
    }
  });

type LocationPrefix = 'boarding' | 'dropoff';
type ValidationContext = z.RefinementCtx;

function validateLocation(
  mode: 'official' | 'custom',
  pointId: string,
  custom: string,
  prefix: LocationPrefix,
  context: ValidationContext,
): void {
  const label = prefix === 'boarding' ? 'ascenso' : 'descenso';
  if (mode === 'official' && !/^[1-9]\d*$/.test(pointId)) {
    context.addIssue({
      code: 'custom',
      path: [`${prefix}PointId`],
      message: `Selecciona el punto oficial de ${label}.`,
    });
  }
  if (mode === 'custom' && !custom) {
    context.addIssue({
      code: 'custom',
      path: [`${prefix}Custom`],
      message: `Ingresa la ubicación personalizada de ${label}.`,
    });
  }
}

export type ReservationFormValues = z.infer<typeof reservationFormSchema>;
export type ReservationLocationMode = z.infer<typeof locationModeSchema>;