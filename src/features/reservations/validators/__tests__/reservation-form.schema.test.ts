import {
  createReservationFormDefaults,
  toReservationInput,
} from '@/features/reservations/utils/reservation-form';
import { reservationFormSchema } from '@/features/reservations/validators/reservation-form.schema';
import { makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

function validValues() {
  return {
    ...createReservationFormDefaults(makeTrip(), makeRoutePoints()),
    passengerName: 'Ana Pérez',
    passengerPhone: '2310000000',
    seatCount: '2',
    notes: 'Lleva una maleta',
  };
}

describe('formulario de reservaciones', () => {
  it('toma precio, hora y puntos del viaje y convierte los valores para el caso de uso', () => {
    const values = validValues();
    expect(reservationFormSchema.safeParse(values).success).toBe(true);
    expect(toReservationInput(values)).toEqual({
      passengerName: 'Ana Pérez',
      passengerPhone: '2310000000',
      boardingPointId: 1,
      boardingCustom: null,
      dropoffPointId: 3,
      dropoffCustom: null,
      boardingTime: '06:40',
      seatCount: 2,
      pricePerPerson: 20000,
      notes: 'Lleva una maleta',
      customLocationsConfirmed: false,
    });
  });

  it('exige ubicaciones personalizadas y confirmación explícita', () => {
    const values = {
      ...validValues(),
      boardingMode: 'custom' as const,
      dropoffMode: 'custom' as const,
    };
    const result = reservationFormSchema.safeParse(values);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors).toMatchObject({
        boardingCustom: expect.any(Array),
        dropoffCustom: expect.any(Array),
        customLocationsConfirmed: expect.any(Array),
      });
    }

    const customValues = {
      ...values,
      boardingCustom: 'Terminal alterna',
      dropoffCustom: 'Centro de Pachuca',
      customLocationsConfirmed: true,
    };
    expect(reservationFormSchema.safeParse(customValues).success).toBe(true);
    expect(toReservationInput(customValues)).toMatchObject({
      boardingPointId: null,
      boardingCustom: 'Terminal alterna',
      dropoffPointId: null,
      dropoffCustom: 'Centro de Pachuca',
    });
  });

  it.each([
    [{ passengerName: ' ' }, 'passengerName'],
    [{ boardingTime: '25:00' }, 'boardingTime'],
    [{ seatCount: '0' }, 'seatCount'],
    [{ seatCount: '1.5' }, 'seatCount'],
    [{ price: '-20' }, 'price'],
    [{ boardingPointId: '' }, 'boardingPointId'],
  ])('rechaza datos visuales inválidos', (override, field) => {
    const result = reservationFormSchema.safeParse({ ...validValues(), ...override });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fieldErrors: Record<string, unknown> = result.error.flatten().fieldErrors;
      expect(fieldErrors[field]).toBeDefined();
    }
  });

  it('usa ubicaciones personalizadas y la salida general cuando no existe ruta', () => {
    const values = createReservationFormDefaults(makeTrip(), []);
    expect(values).toMatchObject({
      boardingMode: 'custom',
      dropoffMode: 'custom',
      boardingTime: '06:40',
      price: '200.00',
    });
  });
});