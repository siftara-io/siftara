import type { DatabaseSync } from "node:sqlite";
import type { MessageSource } from "@siftara/core";
import {
  createWhatsAppSource,
  hasSavedSession,
  type KeyProtector,
} from "@siftara/whatsapp";
import { collect } from "./collect.ts";
import { Connection, type ConnectionState } from "./connection.ts";
import { openDatabase } from "./storage/database.ts";
import { MessageStore } from "./storage/message-store.ts";

export interface EngineOptions {
  /** A folder used only by Siftara, for messages and the WhatsApp session. */
  folder: string;
  protector: KeyProtector;
  onConnection: (state: ConnectionState) => void;
}

/** Everything the app does apart from showing it. */
export class Engine {
  readonly #folder: string;
  readonly #db: DatabaseSync;
  readonly #store: MessageStore;
  readonly #source: MessageSource;
  readonly #connection: Connection;

  constructor({ folder, protector, onConnection }: EngineOptions) {
    this.#folder = folder;
    this.#db = openDatabase(folder);
    this.#store = new MessageStore(this.#db);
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
      collect(this.#source, this.#store, onStatus),
    );
  }

  async close(): Promise<void> {
    await this.#source.stop();
    this.#db.close();
  }
}
