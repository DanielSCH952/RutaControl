import { Text } from 'react-native';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import type { Reservation } from '@/domain/entities/reservation';
import { ReservationEditScreen } from '@/features/reservations/screens/ReservationEditScreen';
import type { AppUseCases } from '@/infrastructure/app-use-cases';
import { makeTrip } from '@/testing/trip-test.helpers';
import { makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { RESERVATION_STATUS } from '@/domain/enums/reservation-status';

const mockRouterBack = jest.fn();
const mockRouterPush = jest.fn();
const mockGetAppUseCases = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    back: (...args: unknown[]) => mockRouterBack(...args),
    push: (...args: unknown[]) => mockRouterPush(...args),
  },
  useLocalSearchParams: jest.fn().mockReturnValue({ id: '7' }),
}));

jest.mock('@/infrastructure/app-use-cases', () => ({
  getAppUseCases: () => mockGetAppUseCases(),
}));

let renderer: ReactTestRenderer | undefined;

afterEach(() => {
  act(() => {
    renderer?.unmount();
  });
  renderer = undefined;
  jest.clearAllMocks();
});

function makeConfirmedReservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: 7,
    tripId: 1,
    passengerName: 'Ana Pérez',
    passengerPhone: null,
    boardingPointId: 1,
    boardingCustom: null,
    dropoffPointId: 3,
    dropoffCustom: null,
    boardingTime: '06:40',
    seatCount: 2,
    pricePerPerson: 20000,
    status: RESERVATION_STATUS.CONFIRMED,
    notes: null,
    createdAt: '2026-11-27T12:30:00.000Z',
    updatedAt: '2026-11-27T12:30:00.000Z',
    ...overrides,
  };
}

async function focus() {
  await act(async () => {
    await Promise.resolve();
  });
}

function elementByTestID(testID: string, eventName: 'onChangeText' | 'onPress'): ReactTestInstance {
  const element = renderer?.root
    .findAllByProps({ testID })
    .filter((candidate) => typeof candidate.props[eventName] === 'function')
    .at(-1);
  if (!element) {
    throw new Error(`No se encontró ${testID}`);
  }
  return element;
}

function textContent(): string {
  const readText = (node: ReactTestInstance): string =>
    node.children
      .map((child) => (typeof child === 'string' ? child : readText(child)))
      .join('');
  return renderer?.root.findAllByType(Text).map(readText).join(' ') ?? '';
}

describe('ReservationEditScreen', () => {
  it('carga la reservación confirmada y muestra el formulario de edición', async () => {
    const reservation = makeConfirmedReservation({ id: 7 });
    const trip = makeTrip({ id: 1 });
    const useCases = {
      getReservationById: { execute: jest.fn().mockResolvedValue(reservation) },
      getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(1)) },
      getTripById: { execute: jest.fn().mockResolvedValue(trip) },
      getReservationsByTrip: { execute: jest.fn().mockResolvedValue([reservation]) },
      updateReservation: { execute: jest.fn().mockResolvedValue(reservation) },
    } as unknown as AppUseCases;
    mockGetAppUseCases.mockResolvedValue(useCases);
    jest.spyOn(console, 'error').mockImplementation(() => {});

    act(() => {
      renderer = create(<ReservationEditScreen />);
    });
    expect(textContent()).toContain('Cargando la reservación');

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    // El formulario debe estar renderizado (no loading, no error)
    expect(textContent()).not.toContain('Cargando la reservación');
    expect(textContent()).not.toContain('No se pudo abrir la edición');
    expect(textContent()).toContain('Nombre del pasajero');
    expect(useCases.getReservationById.execute).toHaveBeenCalledWith(7);
  });

  it('guarda los cambios y vuelve atrás', async () => {
    const reservation = makeConfirmedReservation({ id: 7 });
    const trip = makeTrip({ id: 1 });
    const updateReservation = { execute: jest.fn().mockResolvedValue(reservation) };
    const useCases = {
      getReservationById: { execute: jest.fn().mockResolvedValue(reservation) },
      getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(1)) },
      getTripById: { execute: jest.fn().mockResolvedValue(trip) },
      getReservationsByTrip: { execute: jest.fn().mockResolvedValue([reservation]) },
      updateReservation,
    } as unknown as AppUseCases;
    mockGetAppUseCases.mockResolvedValue(useCases);
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await act(async () => {
      renderer = create(<ReservationEditScreen />);
      await Promise.resolve();
      await Promise.resolve();
    });

    await focus();

    elementByTestID('reservation-passenger-input', 'onChangeText').props.onChangeText('Ana Gómez');
    await act(async () => {
      elementByTestID('reservation-form-submit', 'onPress').props.onPress();
      await Promise.resolve();
    });

    expect(updateReservation.execute).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ passengerName: 'Ana Gómez' }),
    );
    expect(mockRouterBack).toHaveBeenCalled();
  });

  it('bloquea la edición de una reservación cancelada', async () => {
    const cancelled = makeConfirmedReservation({
      id: 7,
      status: RESERVATION_STATUS.CANCELLED,
    });
    const trip = makeTrip({ id: 1 });
    const useCases = {
      getReservationById: { execute: jest.fn().mockResolvedValue(cancelled) },
      getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(1)) },
      getTripById: { execute: jest.fn().mockResolvedValue(trip) },
      getReservationsByTrip: { execute: jest.fn().mockResolvedValue([cancelled]) },
    } as unknown as AppUseCases;
    mockGetAppUseCases.mockResolvedValue(useCases);
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await act(async () => {
      renderer = create(<ReservationEditScreen />);
      await Promise.resolve();
      await Promise.resolve();
    });

    await focus();

    expect(textContent()).toContain('Esta reservación no puede editarse');
  });
});