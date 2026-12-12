import { TELCO_LABELS, TELCO_ORDER, type TelcoSupport } from '@/constants/theme';
import type { Profile } from '@/types';

/** The number linked to `telco` on this profile, or null if none is linked. */
export function linkedPhoneFor(
  profile: Pick<Profile, 'mtnPhone' | 'telecelPhone' | 'atPhone'> | null | undefined,
  telco: TelcoSupport | null | undefined,
): string | null {
  if (!profile || !telco) return null;
  switch (telco) {
    case 'MTN':
      return profile.mtnPhone ?? null;
    case 'Telecel':
      return profile.telecelPhone ?? null;
    case 'AT':
      return profile.atPhone ?? null;
  }
}

export type WalletSummary = {
  telco: TelcoSupport;
  name: string;
  short: string;
  wallet: string;
  phone: string | null;
  linked: boolean;
};

/** Every supported network with its linked number, in display order. */
export function walletsFor(profile: Profile | null | undefined): WalletSummary[] {
  return TELCO_ORDER.map((telco) => {
    const phone = linkedPhoneFor(profile, telco);
    return { telco, ...TELCO_LABELS[telco], phone, linked: !!phone };
  });
}

/** The wallet an envelope will be paid from, or null if it cannot be sent yet. */
export function activeWallet(
  profile: Profile | null | undefined,
  selected: TelcoSupport | null | undefined,
): WalletSummary | null {
  if (!selected) return null;
  const phone = linkedPhoneFor(profile, selected);
  if (!phone) return null;
  return { telco: selected, ...TELCO_LABELS[selected], phone, linked: true };
}
