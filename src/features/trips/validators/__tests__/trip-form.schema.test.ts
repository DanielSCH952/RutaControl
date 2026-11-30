import { DEFAULT_SETTINGS } from '@/domain/entities/settings';
import { createTripFormDefaults, toRoutePointDrafts, toTripDetailsInput } from '@/features/trips/utils/trip-form';
import { tripFormSchema } from '@/features/trips/validators/trip-form.schema';
import { makeTripFormValues } from '@/testing/trip-form-test.helpers';

function issuesFor(values: ReturnType<typeof makeTripFormValues>) {
  return tripFormSchema.safeParse(values).error?.issues ?? [];
}

describe('validación del formulario de viajes', () => {
  it('acepta datos válidos y conserva los identificadores de la ruta', () => {
    const values = makeTripFormValues({ origin: '  Huejutla  ', price: '150,50' });
    const result = tripFormSchema.safeParse(values);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.origin).toBe('Huejutla');
      expect(toTripDetailsInput(result.data)).toMatchObject({
        origin: 'Huejutla',
        pricePerPerson: 15050,
        capacity: 15,
        contactPhone2: null,
      });
      expect(toRoutePointDrafts(result.data).map((point) => point.id)).toEqual([1, 2, 3]);
    }
  });

  it.each([
    [{ origin: '   ' }, 'origin'],
    [{ travelDate: '2026-02-30' }, 'travelDate'],
    [{ departureTime: '24:00' }, 'departureTime'],
    [{ price: '-1' }, 'price'],
    [{ price: '10.999' }, 'price'],
    [{ capacity: '0' }, 'capacity'],
    [{ originReference: '' }, 'originReference'],
  ])('rechaza entradas inválidas en %j', (override, expectedPath) => {
    expect(issuesFor(makeTripFormValues(override)).some((issue) => issue.path[0] === expectedPath)).toBe(
      true,
    );
  });

  it('rechaza una llegada anterior al último punto de la ruta', () => {
    const issues = issuesFor(makeTripFormValues({ destinationTime: '06:30' }));
    expect(issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['destinationTime'] })]),
    );
  });

  it('rechaza horarios intermedios que no respetan el recorrido', () => {
    const values = makeTripFormValues({
      intermediatePoints: [
        { name: 'Centro', reference: 'Parque', estimatedTime: '06:30' },
      ],
    });
    expect(issuesFor(values)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: ['intermediatePoints', 0, 'estimatedTime'] }),
      ]),
    );
  });

  it('usa configuración real para los valores iniciales', () => {
    expect(createTripFormDefaults(DEFAULT_SETTINGS)).toMatchObject({
      capacity: '15',
      contactPhone1: '2311464675',
      contactPhone2: '2311464234',
      intermediatePoints: [],
    });
  });
});
