import { Share } from 'react-native';

import { openNativeShare } from '@/features/sharing/services/native-share';

const originalShare = Share.share;

afterEach(() => {
  Object.defineProperty(Share, 'share', {
    value: originalShare,
    configurable: true,
    writable: true,
  });
  jest.restoreAllMocks();
});

describe('openNativeShare', () => {
  it('comparte el texto mediante el menú nativo del dispositivo', async () => {
    const shareSpy = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });

    await expect(openNativeShare('contenido')).resolves.toBe('shared');
    expect(shareSpy).toHaveBeenCalledWith({ message: 'contenido' });
  });

  it('reporta descarte cuando el usuario cierra el menú sin compartir', async () => {
    jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'dismissedAction', activityType: undefined });

    await expect(openNativeShare('contenido')).resolves.toBe('dismissed');
  });

  it('rechaza con un mensaje claro cuando la plataforma no soporta compartir', async () => {
    Object.defineProperty(Share, 'share', { value: undefined, configurable: true });

    await expect(openNativeShare('contenido')).rejects.toThrow(
      'Compartir no está disponible en este dispositivo.',
    );
  });

  it('propaga los errores devueltos por la plataforma', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('fallo de plataforma'));

    await expect(openNativeShare('contenido')).rejects.toThrow('fallo de plataforma');
  });
});
