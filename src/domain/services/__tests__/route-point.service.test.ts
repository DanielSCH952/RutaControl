import type { RoutePoint } from '@/domain/entities/route-point';
import {
  assertRouteCanBeModified,
  assertRouteReferencesRemainValid,
  validateRoutePoint,
  validateRoutePoints,
} from '@/domain/services/route-point.service';
import { expectDomainError } from '@/testing/domain-test.helpers';
import { makeNewRoutePoints } from '@/testing/sqlite-test.helpers';

function makeRoute(): RoutePoint[] {
  return makeNewRoutePoints(1).map((point, index) => ({ ...point, id: index + 1 }));
}

describe('reglas de puntos de ruta', () => {
  it('normaliza los datos obligatorios y valida la hora', () => {
    expect(
      validateRoutePoint({
        name: '  Centro ',
        reference: '  Parque ',
        estimatedTime: '07:00',
        pointType: 'INTERMEDIATE',
      }),
    ).toMatchObject({ name: 'Centro', reference: 'Parque' });
    expect(() => validateRoutePoint({ ...makeRoute()[0]!, estimatedTime: '24:00' })).toThrow(
      'HH:mm',
    );
  });

  it('valida posiciones, extremos y horarios ordenados', () => {
    const route = makeRoute();
    expect(() => validateRoutePoints(route)).not.toThrow();
    expectDomainError(
      () => validateRoutePoints(route.map((point, index) => ({ ...point, position: index }))),
      { code: 'INVALID_ROUTE_STRUCTURE' },
    );
    expectDomainError(() => validateRoutePoints(route.slice(0, 1)), {
      code: 'INVALID_ROUTE_STRUCTURE',
    });
    expectDomainError(() => validateRoutePoints([route[1]!, route[0]!, route[2]!]), {
      code: 'INVALID_ROUTE_STRUCTURE',
    });
    expect(() =>
      validateRoutePoints(route.map((point) => ({ ...point, estimatedTime: '06:00' }))),
    ).not.toThrow();
    expect(() =>
      validateRoutePoints([
        { ...route[0]!, estimatedTime: '08:00' },
        { ...route[1]!, estimatedTime: '07:00' },
        route[2]!,
      ]),
    ).toThrow('horarios');
  });

  it('bloquea cambios con ocupación y protege referencias de reservaciones', () => {
    const route = makeRoute();
    expectDomainError(() => assertRouteCanBeModified(1), { code: 'ROUTE_EDIT_LOCKED' });
    expectDomainError(
      () =>
        assertRouteReferencesRemainValid(route.slice(1), [
          { boardingPointId: 1, dropoffPointId: 3 },
        ]),
      { code: 'ROUTE_POINT_IN_USE' },
    );
    expectDomainError(
      () =>
        assertRouteReferencesRemainValid(
          route.map((point) =>
            point.id === 1 ? { ...point, position: 2 } : { ...point, position: 1 },
          ),
          [{ boardingPointId: 1, dropoffPointId: 2 }],
        ),
      { code: 'ROUTE_CHANGE_BREAKS_RESERVATION' },
    );
  });
});
