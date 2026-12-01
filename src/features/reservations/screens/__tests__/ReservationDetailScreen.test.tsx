import { Alert } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import type { Reservation } from '@/domain/entities/reservation';
import { ReservationDetailScreen } from '@/features/reservations/screens/ReservationDetailScreen';
import type { AppUseCases } from '@/infrastructure/app-use-cases';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

const mockGetAppUseCases = jest.fn();
const mockRouterBack = jest.fn();
let mockFocusCallback: (() => void) | undefined;

jest.mock('expo-router', () => ({
  router: { back: (...args: unknown[]) => mockRouterBack(...args) },
  useFocusEffect: (callback: () => void) => {
    mockFocusCallback = callback;
  },
  useLocalSearchParams: () => ({ id: '12' }),
}));

jest.mock('@/infrastructure/app-use-cases', () => ({
  getAppUseCases: () => mockGetAppUseCases(),
}));

let renderer: ReactTestRenderer | undefined;

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('ReservationDetailScreen', () => {
  it('solicita confirmación, cancela mediante el caso de uso y refleja los asientos liberados', async () => {
    let reservation: Reservation = makeReservation({ id: 12, tripId: 7, seatCount: 2 });
    const cancelReservation = {
      execute: jest.fn().mockImplementation(async () => {
        reservation = { ...reservation, status: 'CANCELLED' };
        return reservation;
      }),
    };
    const useCases = {
      getReservationById: { execute: jest.fn().mockImplementation(async () => reservation) },
      getTripById: { execute: jest.fn().mockResolvedValue(makeTrip({ id: 7 })) },
      getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(7)) },
      getReservationsByTrip: { execute: jest.fn().mockImplementation(async () => [reservation]) },
      cancelReservation,
    } as unknown as AppUseCases;
    mockGetAppUseCases.mockResolvedValue(useCases);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());

    act(() => {
      renderer = create(<ReservationDetailScreen />);
    });
    await act(async () => {
      mockFocusCallback?.();
      await Promise.resolve();
    });
    expect(JSON.stringify(renderer?.toJSON())).toContain('13');

    act(() => {
      renderer?.root.findByProps({ testID: 'cancel-reservation-button' }).props.onPress();
    });
    expect(cancelReservation.execute).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(
      'Cancelar reservación',
      expect.any(String),
      expect.arrayContaining([expect.objectContaining({ text: 'No, volver' })]),
    );

    const confirmation = alert.mock.calls[0]?.[2]?.find((button) => button.text === 'Sí, cancelar');
    await act(async () => {
      confirmation?.onPress?.();
      await Promise.resolve();
    });

    expect(cancelReservation.execute).toHaveBeenCalledWith(12);
    const content = JSON.stringify(renderer?.toJSON());
    expect(content).toContain('Cancelada');
    expect(content).toContain('ya no ocupan capacidad');
    expect(renderer?.root.findAllByProps({ testID: 'cancel-reservation-button' })).toHaveLength(0);
  });
});