import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Envelope } from '@/types';
import { notifyEnvelopeCompleted } from '@/utils/notifications';

/** Per-account list of envelope ids that have already been announced. */
const NOTIFIED_KEY = 'envelope.notified.v1:';
/** Enough history to never re-announce, without growing forever. */
const NOTIFIED_LIMIT = 500;

/** One check at a time, so two overlapping checks cannot announce the same envelope. */
let queue: Promise<void> = Promise.resolve();

/**
 * Announces envelopes that became completed since this device last looked.
 * Both the in-app polling and the background check call this. The announced
 * ids are stored per account, so neither repeats what the other already said,
 * and reopening the app does not replay the history. The very first look on a
 * device only records what is already there, without notifying.
 */
export function announceCompleted(
  accountId: string,
  list: Envelope[],
  notify: boolean,
): Promise<void> {
  const run = queue.then(() => announce(accountId, list, notify));
  queue = run.catch(() => undefined);
  return run;
}

async function announce(accountId: string, list: Envelope[], notify: boolean): Promise<void> {
  const key = NOTIFIED_KEY + accountId;
  const raw = await AsyncStorage.getItem(key).catch(() => null);
  let ids: string[] = [];
  try {
    ids = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    ids = [];
  }
  const seen = new Set(ids);
  const firstLook = raw === null;

  const fresh = list.filter((envelope) => envelope.status === 'completed' && !seen.has(envelope.id));
  if (fresh.length === 0 && !firstLook) return;

  for (const envelope of fresh) seen.add(envelope.id);
  await AsyncStorage.setItem(
    key,
    JSON.stringify(Array.from(seen).slice(-NOTIFIED_LIMIT)),
  ).catch(() => undefined);

  if (firstLook || !notify) return;
  for (const envelope of fresh) {
    await notifyEnvelopeCompleted(envelope).catch(() => undefined);
  }
}
