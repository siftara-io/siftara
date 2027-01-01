/**
 * # How long to wait before connecting again
 *
 * The wait doubles after each failed try, up to about five minutes.
 */

import { defaultReconnectPolicy, type ReconnectContext } from "baileys";

const FIRST_DELAY_MS = 1_000;
const LONGEST_DELAY_MS = 5 * 60_000;
const JITTER_MS = 1_000;

/** Stops when Baileys says retrying cannot help; otherwise waits longer than Baileys would. */
export function reconnectDelay(context: ReconnectContext): number | false {
  const suggested = defaultReconnectPolicy(context);
  if (suggested === false) return false;
  if (suggested === 0 && context.attempt === 1) return 0;
  const backoff = FIRST_DELAY_MS * 2 ** (context.attempt - 1);
  return Math.min(LONGEST_DELAY_MS, backoff) + Math.random() * JITTER_MS;
}
