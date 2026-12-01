import { Alert } from 'react-native';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import { ReservationCreateScreen } from '@/features/reservations/screens/ReservationCreateScreen';
import type { AppUseCases } from '@/infrastructure/app-use-cases';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

const mockRouterReplace = jest.fn();
const mockRouterBack = jest.fn();
const mockGetAppUseCases = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
  useLocalSearchParams: () => ({ tripId: '7' }),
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
  jest.restoreAllMocks();
});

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

describe('ReservationCreateScreen', () => {
  it('crea mediante el caso de uso y abre la reservación confirmada', async () => {
    const trip = makeTrip({ id: 7 });
    const created = makeReservation({ id: 42, tripId: 7 });
    const createReservation = { execute: jest.fn().mockResolvedValue(created) };
    const useCases = {
      getTripById: { execute: jest.fn().mockResolvedValue(trip) },
      getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(7)) },
      getReservationsByTrip: { execute: jest.fn().mockResolvedValue([]) },
      createReservation,
    } as unknown as AppUseCases;
    mockGetAppUseCases.mockResolvedValue(useCases);
    jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());

    await act(async () => {
      renderer = create(<ReservationCreateScreen />);
      await Promise.resolve();
    });
    act(() => {
      elementByTestID('reservation-passenger-input', 'onChangeText').props.onChangeText('Ana Pérez');
    });
    await act(async () => {
      elementByTestID('reservation-form-submit', 'onPress').props.onPress();
      await Promise.resolve();
    });

    expect(createReservation.execute).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        passengerName: 'Ana Pérez',
        boardingPointId: 1,
        dropoffPointId: 3,
        seatCount: 1,
        pricePerPerson: 20000,
      }),
    );
    expect(mockRouterReplace).toHaveBeenCalledWith({
      pathname: '/reservations/[id]',
      params: { id: '42' },
    });
    expect(Alert.alert).toHaveBeenCalledWith('Reservación creada', expect.stringContaining('confirmada'));
  });
});