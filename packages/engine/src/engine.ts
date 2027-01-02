import type { DatabaseSync } from "node:sqlite";
import { identifierSchema, type MessageSource } from "@siftara/core";
import type { KeyProtector } from "@siftara/secrets";
import { createWhatsAppSource, hasSavedSession } from "@siftara/whatsapp";
import { z } from "zod";
import { userProfileSchema } from "./classify/input.ts";
import { LocalModel } from "./classify/local-model/local-model.ts";
import { collect } from "./collect/collect.ts";
import { Connection, type ConnectionState } from "./collect/connection.ts";
import {
  knowsSender,
  MOST_SHOWN,
  readInbox,
  type Inbox,
} from "./inbox/inbox.ts";
import { searchPhrase } from "./inbox/search-phrase.ts";
import { Sorter } from "./classify/sorter/sorter.ts";
import { ReadMarker } from "./mark-read/read-marker.ts";
import { markReadSettingsSchema } from "./mark-read/settings.ts";
import { openDatabase } from "./storage/database/database.ts";
import { BlockStore } from "./storage/block-store/block-store.ts";
import { ContactStore } from "./storage/contact-store/contact-store.ts";
import { GroupStore } from "./storage/group-store/group-store.ts";
import { MessageStore } from "./storage/message-store/message-store.ts";
import { ProfileStore } from "./storage/profile-store.ts";
import { ReadRequestStore } from "./storage/read-request-store.ts";
import { RunStore, type SavedMessage } from "./storage/run-store.ts";
import { whatsAppLink } from "./inbox/whatsapp-link.ts";

/** The best one measured so far with `pnpm accuracy`. Issue #11 settles the choice. */
const MODEL = "hf.co/Sunbird/Sunflower-Qwen3.5-9B-GGUF:Q4_K_M";

const personId = z.int().positive();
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
  readonly #contacts: ContactStore;
  readonly #source: MessageSource;
  readonly #connection: Connection;
  readonly #runs: RunStore;
  readonly #profiles: ProfileStore;
  readonly #groups: GroupStore;
  readonly #blocks: BlockStore;
  readonly #sorter: Sorter;
  readonly #readRequests: ReadRequestStore;
  readonly #readMarker: ReadMarker;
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
    this.#contacts = new ContactStore(this.#db);
    this.#runs = new RunStore(this.#db);
    this.#profiles = new ProfileStore(this.#db);
    this.#groups = new GroupStore(this.#db);
    this.#blocks = new BlockStore(this.#db);
    this.#onInboxChange = onInboxChange;
    this.#sorter = new Sorter(this.#runs, new LocalModel(MODEL), onInboxChange);
    this.#connection = new Connection((state) => {
      onConnection(state);
      if (state.status === "connected") this.#readMarker.resume();
    });
    this.#source = createWhatsAppSource({
      folder,
      protector,
      onLinkCode: (code) => {
        this.#connection.setLinkCode(code);
      },
    });
    this.#readRequests = new ReadRequestStore(this.#db);
    this.#readMarker = new ReadMarker(
      this.#readRequests,
      () => this.#connection.state.status === "connected",
      async (refs) => this.#source.actions.markRead?.(refs),
    );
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
      collect(
        this.#source,
        this.#store,
        this.#contacts,
        onStatus,
        this.#onInboxChange,
      ),
    );
  }

  get inbox(): Inbox {
    return readInbox(
      this.#runs,
      this.#profiles,
      this.#groups,
      this.#blocks,
      this.#readRequests.settings,
      this.#sorter.isSorting,
    );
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

  /** Takes messages out of the lists, or puts them back. Unless turned off, WhatsApp is told that the done ones were read. */
  setDone(messageIds: unknown, isDone: unknown): void {
    const ids = shownIds.parse(messageIds);
    const done = z.boolean().parse(isDone);
    this.#runs.setDone(ids, done);
    this.#readMarker.setDone(ids, done);
    this.#onInboxChange();
  }

  /** Keeps a message in the list of pinned ones, even once it is done, or stops doing so. */
  setPinned(id: unknown, isPinned: unknown): void {
    this.#runs.setPinned(messageId.parse(id), z.boolean().parse(isPinned));
    this.#onInboxChange();
  }

  /** Shows everything from a group without sorting it, or stops doing so. */
  setFollowed(chatId: unknown, isFollowed: unknown): void {
    this.#groups.setFollowed(
      identifierSchema.parse(chatId),
      z.boolean().parse(isFollowed),
    );
    this.#onInboxChange();
  }

  /** Hides everything from the sender of this message. WhatsApp is not told. */
  blockSender(id: unknown): void {
    const saved = this.#saved(id);
    if (!knowsSender(saved)) throw new Error("The sender is not known");
    const { message, chat } = saved;
    const name =
      message.senderName ??
      (chat.type === "private" ? chat.name : null) ??
      "Unknown sender";
    this.#blocks.block(message.ref, name);
    this.#onInboxChange();
  }

  unblock(id: unknown): void {
    this.#blocks.unblock(personId.parse(id));
    this.#onInboxChange();
  }

  /** Erases the done messages from this Mac. It changes nothing in WhatsApp. */
  eraseDone(): void {
    this.#runs.eraseDone();
    this.#onInboxChange();
  }

  saveMarkRead(settings: unknown): void {
    this.#readMarker.saveSettings(markReadSettingsSchema.parse(settings));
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
    this.#readMarker.stop();
    await this.#source.stop();
    this.#db.close();
  }
}
