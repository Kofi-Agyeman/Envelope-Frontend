import { AMOUNT } from '@/constants/config';
import { formatMoney } from '@/utils/format';

export type AmountKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back';

/** What the amount reads after a keypad press. Ignores keys that make no sense. */
export function pressAmountKey(raw: string, key: AmountKey): string {
  if (key === 'back') return raw.slice(0, -1);
  if (key === '.') return raw.includes('.') ? raw : `${raw || '0'}.`;
  const [whole, decimals] = raw.split('.');
  if (decimals !== undefined) return decimals.length >= 2 ? raw : raw + key;
  if (whole === '0') return key;
  return whole.length >= 4 ? raw : raw + key;
}

export function parseAmount(raw: string): number {
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
}

/** Why an amount cannot be sent, or null if it can. */
export function amountProblem(value: number): string | null {
  if (value > AMOUNT.max) return `The most you can send is ${formatMoney(AMOUNT.max, { decimals: false })}`;
  if (value < AMOUNT.min) return `The least you can send is ${formatMoney(AMOUNT.min, { decimals: false })}`;
  return null;
}
