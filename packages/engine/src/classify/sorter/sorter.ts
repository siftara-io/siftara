import {
  ModelUnavailableError,
  type LocalModel,
} from "../local-model/local-model.ts";
import { classify } from "../classifier/classifier.ts";
import type { UserProfile } from "../input.ts";
import { CONTEXT_MESSAGES, PROMPT_VERSION } from "../prompt/prompt.ts";
import type { RunStore, UnsortedMessage } from "../../storage/run-store.ts";

/** Sorts the messages that have no label yet, one at a time and in only one run at once. */
export class Sorter {
  readonly #store: RunStore;
  readonly #model: Pick<LocalModel, "name" | "ask">;
  readonly #onProgress: () => void;
  #current: Promise<void> | undefined;
  #stopped = false;

  constructor(
    store: RunStore,
    model: Pick<LocalModel, "name" | "ask">,
    onProgress: () => void,
  ) {
    this.#store = store;
    this.#model = model;
    this.#onProgress = onProgress;
  }

  get isSorting(): boolean {
    return this.#current !== undefined;
  }

  /** Joins the current run if there is one. A run that was cut off is simply continued by the next. */
  run(user: UserProfile): Promise<void> {
    this.#current ??= this.#sortAll(user).finally(() => {
      this.#current = undefined;
      if (!this.#stopped) this.#onProgress();
    });
    return this.#current;
  }

  /** Nothing is written after this, so the database can be closed. */
  stop(): void {
    this.#stopped = true;
  }

  async #sortAll(user: UserProfile): Promise<void> {
    const runId = this.#store.start(this.#model.name, PROMPT_VERSION);
    try {
      let next = this.#store.nextUnsorted();
      while (next) {
        await this.#sortOne(runId, next, user);
        if (this.#stopped) return;
        this.#onProgress();
        next = this.#store.nextUnsorted();
      }
      this.#store.finish(runId, null);
    } catch (error) {
      if (this.#stopped) return;
      const isModel = error instanceof ModelUnavailableError;
      this.#store.finish(runId, isModel ? "model-unavailable" : "failed");
    }
  }

  async #sortOne(
    runId: number,
    unsorted: UnsortedMessage,
    user: UserProfile,
  ): Promise<void> {
    const { id, message, chat, chatPreference } = unsorted;
    const before = this.#store.messagesBefore(id, CONTEXT_MESSAGES);
    const label = await classify(
      { message, chat, chatPreference, before, user },
      this.#model,
    );
    if (!this.#stopped) this.#store.saveLabel(runId, unsorted, label);
  }
}
