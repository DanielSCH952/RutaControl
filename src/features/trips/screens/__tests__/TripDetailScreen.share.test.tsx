import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TripDetailScreen } from '@/features/trips/screens/TripDetailScreen';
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
  useLocalSearchParams: () => ({ id: '7' }),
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

function mockUseCases(reservations: ReturnType<typeof makeReservation>[]) {
  mockGetAppUseCases.mockResolvedValue({
    getTripById: { execute: jest.fn().mockResolvedValue(makeTrip({ id: 7 })) },
    getRoutePointsByTrip: { execute: jest.fn().mockResolvedValue(makeRoutePoints(7)) },
    getReservationsByTrip: { execute: jest.fn().mockResolvedValue(reservations) },
  });
}

async function renderTripDetail() {
  act(() => {
    renderer = create(<TripDetailScreen />);
  });
  await act(async () => {
    mockFocusCallback?.();
    await Promise.resolve();
  });
}

describe('compartir la lista de reservaciones desde el detalle del viaje', () => {
  it('comparte un texto con solo las reservaciones confirmadas del viaje', async () => {
    mockUseCases([
      makeReservation({ id: 1, tripId: 7, passengerName: 'Ana Pérez' }),
      makeReservation({ id: 2, tripId: 7, passengerName: 'Beto López', status: 'CANCELLED' }),
    ]);
    (openNativeShare as jest.Mock).mockResolvedValue('shared');

    await renderTripDetail();

    act(() => {
      renderer?.root.findByProps({ testID: 'share-trip-list-button' }).props.onPress();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(openNativeShare).toHaveBeenCalledTimes(1);
    const sharedText = (openNativeShare as jest.Mock).mock.calls[0]?.[0] as string;
    expect(sharedText).toContain('Ana Pérez');
    expect(sharedText).not.toContain('Beto López');
  });

  it('oculta la acción de compartir cuando no hay reservaciones confirmadas', async () => {
    mockUseCases([makeReservation({ id: 1, tripId: 7, status: 'CANCELLED' })]);

    await renderTripDetail();

    expect(renderer?.root.findAllByProps({ testID: 'share-trip-list-button' })).toHaveLength(0);
  });

  it('muestra un error cuando el menú nativo falla', async () => {
    mockUseCases([makeReservation({ id: 1, tripId: 7 })]);
    (openNativeShare as jest.Mock).mockRejectedValue(new Error('fallo de plataforma'));

    await renderTripDetail();

    act(() => {
      renderer?.root.findByProps({ testID: 'share-trip-list-button' }).props.onPress();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(JSON.stringify(renderer?.toJSON())).toContain('fallo de plataforma');
  });
});
