import { getRetentionCutoffDate } from '@/domain/services/data-retention.service';
import { validateSettings } from '@/domain/services/settings.service';

describe('configuración y retención de dominio', () => {
  it('normaliza teléfonos sin imponer un formato no especificado', () => {
    expect(
      validateSettings({
        defaultCapacity: 15,
        defaultContactPhone1: ' +52 231 146 4675 ',
        defaultContactPhone2: ' ',
      }),
    ).toEqual({
      defaultCapacity: 15,
      defaultContactPhone1: '+52 231 146 4675',
      defaultContactPhone2: null,
    });
  });

  it.each([0, -10, 2.2, Number.POSITIVE_INFINITY])(
    'rechaza capacidad inválida: %s',
    (defaultCapacity) => {
      expect(() =>
        validateSettings({
          defaultCapacity,
          defaultContactPhone1: null,
          defaultContactPhone2: null,
        }),
      ).toThrow('La capacidad predeterminada debe ser un entero mayor que cero.');
    },
  );

  it('calcula el límite por días calendario locales y conserva el día catorce', () => {
    expect(getRetentionCutoffDate(new Date(2026, 10, 27, 12))).toBe('2026-11-13');
    expect(getRetentionCutoffDate(new Date(2026, 0, 10, 12))).toBe('2025-12-27');
    expect(getRetentionCutoffDate(new Date(2028, 1, 29, 12))).toBe('2028-02-15');
  });

  it('rechaza una fecha de mantenimiento inválida', () => {
    expect(() => getRetentionCutoffDate(new Date(Number.NaN))).toThrow(
      'La fecha de referencia para el mantenimiento no es válida.',
    );
  });
});
