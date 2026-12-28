import { Platform, Share } from 'react-native';
import { formatMoney } from '@/utils/format';
import type { Envelope } from '@/types';

/** Opens the system share sheet with a ready-written message and claim link. */
export async function shareEnvelope(envelope: Pick<Envelope, 'amount' | 'shareUrl'>): Promise<void> {
  const message = `I've sent you an Envelope worth ${formatMoney(envelope.amount)}. Open this link to claim it:\n\n${envelope.shareUrl}`;
  try {
    await Share.share(
      Platform.OS === 'ios' ? { message, url: envelope.shareUrl } : { message },
      { dialogTitle: 'Share envelope' },
    );
  } catch {
    // The user dismissed the share sheet.
  }
}

/** The claim link as people read it, without the protocol. */
export const displayLink = (url: string) => url.replace(/^https?:\/\//, '');
