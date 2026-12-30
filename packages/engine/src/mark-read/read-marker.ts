import type { MessageRef } from "@siftara/core";
import type { ReadRequestStore } from "../storage/read-request-store.ts";
import type { MarkReadSettings } from "./settings.ts";

/** Longer than the window offers to undo, because WhatsApp cannot take it back. */
export const UNDO_MS = 10_000;
export const RETRY_MS = 60_000;

/** Tells WhatsApp which messages were read: only the ones the user marked as done. */
export class ReadMarker {
  readonly #requests: ReadRequestStore;
  readonly #isConnected: () => boolean;
  readonly #send: (refs: readonly MessageRef[]) => Promise<void>;
  #timer: NodeJS.Timeout | undefined;
  #isSending = false;
  #isStopped = false;

  constructor(
    requests: ReadRequestStore,
    isConnected: () => boolean,
    send: (refs: readonly MessageRef[]) => Promise<void>,
  ) {
    this.#requests = requests;
    this.#isConnected = isConnected;
    this.#send = send;
  }

  setDone(messageIds: readonly number[], isDone: boolean): void {
    this.#requests.withdraw(messageIds);
    if (isDone) this.#requests.add(messageIds);
    this.#plan();
  }

  saveSettings(settings: MarkReadSettings): void {
    this.#requests.saveSettings(settings);
    this.#plan();
  }

  /** Call it once connected, for what was waiting. */
  resume(): void {
    this.#plan();
  }

  stop(): void {
    this.#isStopped = true;
    clearTimeout(this.#timer);
  }

  #plan(soonestMs = 0): void {
    clearTimeout(this.#timer);
    const first = this.#requests.firstWaitingSince();
    if (first === null) return;
    const wait = Math.max(soonestMs, first + UNDO_MS - Date.now());
    this.#timer = setTimeout(() => void this.#sendDue(), wait);
  }

  async #sendDue(): Promise<void> {
    // Whichever of the two ends the wait plans again.
    if (this.#isSending || !this.#isConnected()) return;
    this.#isSending = true;
    let retryMs = 0;
    try {
      const due = this.#requests.waitingSince(Date.now() - UNDO_MS);
      if (due.length > 0) await this.#send(due.map(({ ref }) => ref));
      if (!this.#isStopped) this.#requests.markSent(due.map(({ id }) => id));
    } catch {
      retryMs = RETRY_MS;
    } finally {
      this.#isSending = false;
    }
    if (!this.#isStopped) this.#plan(retryMs);
  }
}
