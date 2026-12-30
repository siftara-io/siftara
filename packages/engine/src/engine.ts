import type { DatabaseSync } from "node:sqlite";
import type { MessageSource } from "@siftara/core";
import type { KeyProtector } from "@siftara/secrets";
import { createWhatsAppSource, hasSavedSession } from "@siftara/whatsapp";
import { z } from "zod";
import { userProfileSchema } from "./classify/input.ts";
import { LocalModel } from "./classify/local-model/local-model.ts";
import { collect } from "./collect/collect.ts";
import { Connection, type ConnectionState } from "./collect/connection.ts";
import { MOST_SHOWN, readInbox, type Inbox } from "./inbox/inbox.ts";
import { searchPhrase } from "./inbox/search-phrase.ts";
import { Sorter } from "./classify/sorter/sorter.ts";
import { openDatabase } from "./storage/database/database.ts";
import { MessageStore } from "./storage/message-store/message-store.ts";
import { ProfileStore } from "./storage/profile-store.ts";
import { RunStore, type SavedMessage } from "./storage/run-store.ts";
import { whatsAppLink } from "./inbox/whatsapp-link.ts";

/** The best one measured so far with `pnpm accuracy`. Issue #11 settles the choice. */
const MODEL = "hf.co/Sunbird/Sunflower-Qwen3.5-9B-GGUF:Q4_K_M";

const messageId = z.int().positive();
/** Never more than one list can show, so nothing is marked unseen. */
const shownIds = z.array(messageId).min(1).max(MOST_SHOWN);

export interface EngineOptions {
  /** A folder used only by Siftara, for messages and the WhatsApp session. */
  folder: string;
  protector: KeyProtector;
  onConnection: (state: ConnectionState) => void;
  /** Something in the inbox is different now. */
  onInboxChange: () => void;
}

/** Everything the app does apart from showing it. */
export class Engine {
  readonly #folder: string;
  readonly #db: DatabaseSync;
  readonly #store: MessageStore;
  readonly #source: MessageSource;
  readonly #connection: Connection;
  readonly #runs: RunStore;
  readonly #profiles: ProfileStore;
  readonly #sorter: Sorter;
  readonly #onInboxChange: () => void;

  constructor({
    folder,
    protector,
    onConnection,
    onInboxChange,
  }: EngineOptions) {
    this.#folder = folder;
    this.#db = openDatabase(folder);
    this.#store = new MessageStore(this.#db);
    this.#runs = new RunStore(this.#db);
    this.#profiles = new ProfileStore(this.#db);
    this.#onInboxChange = onInboxChange;
    this.#sorter = new Sorter(this.#runs, new LocalModel(MODEL), onInboxChange);
    this.#connection = new Connection(onConnection);
    this.#source = createWhatsAppSource({
      folder,
      protector,
      onLinkCode: (code) => {
        this.#connection.setLinkCode(code);
      },
    });
  }

  get connection(): ConnectionState {
    return this.#connection.state;
  }

  /** Reconnects an account that was linked before. Linking a new one is left to the user. */
  async resume(): Promise<void> {
    if (hasSavedSession(this.#folder)) await this.connect();
  }

  connect(): Promise<void> {
    return this.#connection.run((onStatus) =>
      collect(this.#source, this.#store, onStatus, this.#onInboxChange),
    );
  }

  get inbox(): Inbox {
    return readInbox(this.#runs, this.#profiles, this.#sorter.isSorting);
  }

  /** Checks what it is given, because it comes from the window. */
  saveProfile(profile: unknown): void {
    this.#profiles.save(userProfileSchema.parse(profile));
    this.#onInboxChange();
  }

  /** Starts sorting and returns at once. Progress is reported as changes to the inbox. */
  sort(): void {
    const profile = this.#profiles.get();
    if (!profile) throw new Error("Nothing is known about the user yet");
    void this.#sorter.run(profile);
    this.#onInboxChange();
  }

  /** Takes messages out of the lists, or puts them back. WhatsApp is not told. */
  setDone(messageIds: unknown, isDone: unknown): void {
    this.#runs.setDone(shownIds.parse(messageIds), z.boolean().parse(isDone));
    this.#onInboxChange();
  }

  /** Where WhatsApp's own app can answer this message. Built here, so the window cannot choose it. */
  linkTo(messageId: unknown): string {
    return whatsAppLink(this.#saved(messageId).chat);
  }

  /** What to look for in WhatsApp's search. Chosen here, so the window cannot decide what is copied. */
  searchPhraseOf(messageId: unknown): string {
    const phrase = searchPhrase(this.#saved(messageId).message.content);
    if (phrase === null) throw new Error("This message has no words");
    return phrase;
  }

  #saved(id: unknown): SavedMessage {
    const saved = this.#runs.saved(messageId.parse(id));
    if (!saved) throw new Error("This message is not known");
    return saved;
  }

  async close(): Promise<void> {
    this.#sorter.stop();
    await this.#source.stop();
    this.#db.close();
  }
}
