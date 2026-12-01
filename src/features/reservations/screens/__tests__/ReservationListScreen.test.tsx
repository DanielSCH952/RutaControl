import { Text } from 'react-native';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import type { Reservation } from '@/domain/entities/reservation';
import { ReservationListScreen } from '@/features/reservations/screens/ReservationListScreen';
import type { AppUseCases } from '@/infrastructure/app-use-cases';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockGetAppUseCases = jest.fn();
let mockFocusCallback: (() => void) | undefined;

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
  useFocusEffect: (callback: () => void) => {
    mockFocusCallback = callback;
  },
  useLocalSearchParams: () => ({ tripId: '7' }),
}));

jest.mock('@/infrastructure/app-use-cases', () => ({
  getAppUseCases: () => mockGetAppUseCases(),
}));

let renderer: ReactTestRenderer | undefined;

beforeEach(() => {
  mockFocusCallback = undefined;
});

afterEach(() => {
  act(() => {
    renderer?.unmount();
  });
  renderer = undefined;
  jest.clearAllMocks();
});

function makeUseCases(reservations: Reservation[]) {
  const trip = makeTrip({ id: 7 });
  return {
    getTripById: { execute: jest.fn().mockResolvedValue(trip) },
    getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(7)) },
    getReservationsByTrip: { execute: jest.fn().mockResolvedValue(reservations) },
  } as unknown as AppUseCases;
}

async function focus() {
  await act(async () => {
    mockFocusCallback?.();
    await Promise.resolve();
  });
}

function press(testID: string) {
  const button = renderer?.root
    .findAllByProps({ testID })
    .filter((candidate: ReactTestInstance) => typeof candidate.props.onPress === 'function')
    .at(-1);
  if (!button) {
    throw new Error(`No se encontró ${testID}`);
  }
  act(() => button.props.onPress());
}

function textContent(): string {
  const readText = (node: ReactTestInstance): string =>
    node.children
      .map((child) => (typeof child === 'string' ? child : readText(child)))
      .join('');
  return renderer?.root.findAllByType(Text).map(readText).join(' ') ?? '';
}

describe('ReservationListScreen', () => {
  it('consulta exclusivamente el viaje indicado, muestra vacío y navega al alta', async () => {
    const useCases = makeUseCases([]);
    mockGetAppUseCases.mockResolvedValue(useCases);
    act(() => {
      renderer = create(<ReservationListScreen />);
    });
    expect(textContent()).toContain('Cargando reservaciones');

    await focus();

    expect(useCases.getReservationsByTrip.execute).toHaveBeenCalledWith(7);
    expect(textContent()).toContain('Aún no hay reservaciones');
    press('create-reservation-button');
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/reservations/create',
      params: { tripId: '7' },
    });
  });

  it('abre el detalle y recalcula disponibilidad al recargar una cancelación', async () => {
    const confirmed = makeReservation({ id: 12, tripId: 7, seatCount: 2 });
    const useCases = makeUseCases([confirmed]);
    mockGetAppUseCases.mockResolvedValue(useCases);
    act(() => {
      renderer = create(<ReservationListScreen />);
    });
    await focus();

    expect(textContent()).toContain('13');
    press('open-reservation-12');
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/reservations/[id]',
      params: { id: '12' },
    });

    useCases.getReservationsByTrip.execute = jest
      .fn()
      .mockResolvedValue([{ ...confirmed, status: 'CANCELLED' }]);
    await focus();
    const content = textContent();
    expect(content).toContain('Cancelada');
    expect(content).not.toContain('13');
  });

  it('presenta el error de consulta sin mostrar una lista vacía engañosa', async () => {
    const useCases = makeUseCases([]);
    useCases.getReservationsByTrip.execute = jest
      .fn()
      .mockRejectedValue(new Error('Error de lectura'));
    mockGetAppUseCases.mockResolvedValue(useCases);
    act(() => {
      renderer = create(<ReservationListScreen />);
    });

    await focus();

    const content = textContent();
    expect(content).toContain('No se pudieron cargar las reservaciones');
    expect(content).toContain('Error de lectura');
    expect(content).not.toContain('Aún no hay reservaciones');
  });
});