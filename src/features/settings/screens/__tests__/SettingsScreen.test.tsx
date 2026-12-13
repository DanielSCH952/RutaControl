import { Text } from 'react-native';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import type { AppSettings } from '@/domain/entities/settings';
import { SettingsScreen } from '@/features/settings/screens/SettingsScreen';
import type { AppUseCases } from '@/infrastructure/app-use-cases';

const mockRouterPush = jest.fn();
const mockGetAppUseCases = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
  },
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

function makeSettings(settings: Partial<AppSettings> = {}): AppSettings {
  return {
    defaultCapacity: 15,
    defaultContactPhone1: '2311464675',
    defaultContactPhone2: '2311464234',
    ...settings,
  };
}

async function waitForReady() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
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

describe('SettingsScreen', () => {
  it('carga y muestra el formulario de configuración', async () => {
    const settings = makeSettings();
    mockGetAppUseCases.mockResolvedValue({
      getSettings: { execute: jest.fn().mockResolvedValue(settings) },
    } as unknown as AppUseCases);

    act(() => {
      renderer = create(<SettingsScreen />);
    });
    expect(textContent()).toContain('Cargando la configuración');

    await waitForReady();

    // El formulario debe estar renderizado (no loading, no error)
    expect(textContent()).not.toContain('Cargando la configuración');
    expect(textContent()).not.toContain('No se pudo abrir la configuración');
    expect(textContent()).toContain('Guardar configuración');
    expect(textContent()).toContain('Capacidad predeterminada');
  });

  it('guarda nuevos valores de configuración', async () => {
    const current = makeSettings({ defaultCapacity: 18 });
    const updated = makeSettings({ defaultCapacity: 20 });
    const getSettings = { execute: jest.fn().mockResolvedValue(current) };
    const updateSettings = { execute: jest.fn().mockResolvedValue(updated) };
    mockGetAppUseCases.mockResolvedValue({
      getSettings,
      updateSettings,
    } as unknown as AppUseCases);
    jest.spyOn(console, 'error').mockImplementation(() => {});

    act(() => {
      renderer = create(<SettingsScreen />);
    });
    await waitForReady();

    elementByTestID('settings-capacity-input', 'onChangeText').props.onChangeText('20');
    await act(async () => {
      elementByTestID('settings-form-submit', 'onPress').props.onPress();
      await Promise.resolve();
    });

    expect(updateSettings.execute).toHaveBeenCalledWith({
      defaultCapacity: 20,
      defaultContactPhone1: '2311464675',
      defaultContactPhone2: '2311464234',
    });
  });
});