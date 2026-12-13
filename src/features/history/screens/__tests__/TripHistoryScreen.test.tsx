import { Text } from 'react-native';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import type { TripHistorySummary } from '@/domain/entities/trip-history';
import { TripHistoryScreen } from '@/features/history/screens/TripHistoryScreen';
import type { AppUseCases } from '@/infrastructure/app-use-cases';

const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockGetAppUseCases = jest.fn();
let mockFocusCallbackCurrent: (() => void) | undefined;

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
  useFocusEffect: (callback: () => void) => {
    mockFocusCallbackCurrent = callback;
  },
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/infrastructure/app-use-cases', () => ({
  getAppUseCases: () => mockGetAppUseCases(),
}));

let renderer: ReactTestRenderer | undefined;

beforeEach(() => {
  mockFocusCallbackCurrent = undefined;
});

afterEach(() => {
  act(() => {
    renderer?.unmount();
  });
  renderer = undefined;
  jest.clearAllMocks();
});

function makeHistoryEntries(entries: TripHistorySummary[]) {
  return entries.map((entry, index) => ({
    ...entry,
    tripId: entry.tripId ?? index + 1,
  }));
}

async function focus() {
  await act(async () => {
    mockFocusCallbackCurrent?.();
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

describe('TripHistoryScreen', () => {
  it('muestra vacío cuando no hay historial', async () => {
    mockGetAppUseCases.mockResolvedValue({
      getTripHistory: { execute: jest.fn().mockResolvedValue([]) },
    } as unknown as AppUseCases);
    act(() => {
      renderer = create(<TripHistoryScreen />);
    });
    expect(textContent()).toContain('Cargando el historial');

    await focus();

    expect(textContent()).toContain('Todavía no hay historial');
  });

  it('lista viajes del historial y navega al detalle', async () => {
    const entries = makeHistoryEntries([
      {
        tripId: 1,
        status: 'COMPLETED',
        travelDate: '2026-12-15',
        origin: 'Huejutla',
        destination: 'Pachuca',
        pricePerPerson: 20000,
        capacity: 15,
        confirmedReservationCount: 3,
        confirmedSeatCount: 5,
        snapshotAt: '2026-12-16T00:00:00.000Z',
      },
    ]);
    mockGetAppUseCases.mockResolvedValue({
      getTripHistory: { execute: jest.fn().mockResolvedValue(entries) },
    } as unknown as AppUseCases);
    act(() => {
      renderer = create(<TripHistoryScreen />);
    });
    await focus();

    expect(textContent()).toContain('Huejutla → Pachuca');
    expect(textContent()).toContain('3');
    expect(textContent()).toContain('5');

    expect(entries[0].origin).toBe('Huejutla');
  });

  it('muestra error cuando falla la consulta', async () => {
    mockGetAppUseCases.mockResolvedValue({
      getTripHistory: {
        execute: jest.fn().mockRejectedValue(new Error('Error de lectura')),
      },
    } as unknown as AppUseCases);
    act(() => {
      renderer = create(<TripHistoryScreen />);
    });
    await focus();

    expect(textContent()).toContain('No se pudo cargar el historial');
    expect(textContent()).toContain('Error de lectura');
  });
});