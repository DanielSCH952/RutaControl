import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { ReservationDetailScreen } from '@/features/reservations/screens/ReservationDetailScreen';
import { openNativeShare } from '@/features/sharing/services/native-share';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

const mockGetAppUseCases = jest.fn();
let mockFocusCallback: (() => void) | undefined;

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useFocusEffect: (callback: () => void) => {
    mockFocusCallback = callback;
  },
  useLocalSearchParams: () => ({ id: '12' }),
}));

jest.mock('@/infrastructure/app-use-cases', () => ({
  getAppUseCases: () => mockGetAppUseCases(),
}));

jest.mock('@/features/sharing/services/native-share', () => ({
  openNativeShare: jest.fn(),
}));

let renderer: ReactTestRenderer | undefined;

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

function mockUseCasesWith(reservation: ReturnType<typeof makeReservation>) {
  mockGetAppUseCases.mockResolvedValue({
    getReservationById: { execute: jest.fn().mockResolvedValue(reservation) },
    getTripById: { execute: jest.fn().mockResolvedValue(makeTrip({ id: 7 })) },
    getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(7)) },
    getReservationsByTrip: { execute: jest.fn().mockResolvedValue([reservation]) },
  });
}

async function renderReservationDetail() {
  act(() => {
    renderer = create(<ReservationDetailScreen />);
  });
  await act(async () => {
    mockFocusCallback?.();
    await Promise.resolve();
  });
}

describe('compartir una reservación individual', () => {
  it('comparte el texto con los datos acordados del pasajero', async () => {
    mockUseCasesWith(makeReservation({ id: 12, tripId: 7, passengerName: 'Ana Pérez' }));
    (openNativeShare as jest.Mock).mockResolvedValue('shared');

    await renderReservationDetail();

    act(() => {
      renderer?.root.findByProps({ testID: 'share-reservation-button' }).props.onPress();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(openNativeShare).toHaveBeenCalledTimes(1);
    const sharedText = (openNativeShare as jest.Mock).mock.calls[0]?.[0] as string;
    expect(sharedText).toContain('Pasajero: Ana Pérez');
    expect(sharedText).toContain('Asientos: 2');
    expect(sharedText).toContain('Hora de abordaje: 06:40 h');
  });

  it('muestra un error cuando el menú nativo falla', async () => {
    mockUseCasesWith(makeReservation({ id: 12, tripId: 7 }));
    (openNativeShare as jest.Mock).mockRejectedValue(new Error('fallo de plataforma'));

    await renderReservationDetail();

    act(() => {
      renderer?.root.findByProps({ testID: 'share-reservation-button' }).props.onPress();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(JSON.stringify(renderer?.toJSON())).toContain('fallo de plataforma');
  });
});
