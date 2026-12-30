import type { MessageRef } from "@siftara/core";
import type { ReadRequestStore } from "../storage/read-request-store.ts";
import type { MarkReadSettings } from "./settings.ts";

export const RETRY_MS = 60_000;

/** Tells WhatsApp which messages were read: only the ones the user marked as done. */
export class ReadMarker {
  readonly #requests: ReadRequestStore;
  readonly #isConnected: () => boolean;
  readonly #send: (refs: readonly MessageRef[]) => Promise<void>;
  #retry: NodeJS.Timeout | undefined;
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
    void this.#sendWaiting();
  }

  saveSettings(settings: MarkReadSettings): void {
    this.#requests.saveSettings(settings);
    void this.#sendWaiting();
  }

  /** Call it once connected, for what was waiting. */
  resume(): void {
    void this.#sendWaiting();
  }

  stop(): void {
    this.#isStopped = true;
    clearTimeout(this.#retry);
  }

  async #sendWaiting(): Promise<void> {
    // Being connected again starts it again, and so does marking another message.
    if (this.#isSending || !this.#isConnected()) return;
    clearTimeout(this.#retry);
    this.#isSending = true;
    try {
      // More can be marked as done while the first ones are being sent.
      let waiting = this.#requests.waiting();
      while (waiting.length > 0) {
        await this.#send(waiting.map(({ ref }) => ref));
        if (this.#isStopped) return;
        this.#requests.markSent(waiting.map(({ id }) => id));
        waiting = this.#requests.waiting();
      }
    } catch {
      if (this.#isStopped) return;
      this.#retry = setTimeout(() => void this.#sendWaiting(), RETRY_MS);
    } finally {
      this.#isSending = false;
    }
  }
}
