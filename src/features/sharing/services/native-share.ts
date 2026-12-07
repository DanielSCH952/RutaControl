import { Share } from 'react-native';

export type ShareOutcome = 'shared' | 'dismissed';

export async function openNativeShare(message: string): Promise<ShareOutcome> {
  if (typeof Share.share !== 'function') {
    throw new Error('Compartir no está disponible en este dispositivo.');
  }

  const result = await Share.share({ message });
  return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
}
