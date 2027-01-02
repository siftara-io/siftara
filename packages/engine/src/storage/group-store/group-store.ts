import type { DatabaseSync } from "node:sqlite";
import type { ChatPreference } from "@siftara/core";

/** A group the user can follow, to see everything that is said in it. */
export interface Group {
  chatId: string;
  name: string | null;
  isFollowed: boolean;
}

const FOLLOWED: ChatPreference = "always-relevant";
const NOT_FOLLOWED: ChatPreference = "automatic";

/** SQL that tells whether the user follows a chat. */
export const IS_FOLLOWED = `chats.preference = '${FOLLOWED}'`;

/** The groups that have sent something, and which of them the user follows. */
export class GroupStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  /** By name. */
  all(): Group[] {
    return this.#db
      .prepare(
        `SELECT chat_id, name, ${IS_FOLLOWED} AS is_followed FROM chats
         WHERE type = 'group' ORDER BY name COLLATE NOCASE, chat_id`,
      )
      .all()
      .map((row) => ({
        chatId: String(row["chat_id"]),
        name: row["name"] === null ? null : String(row["name"]),
        isFollowed: row["is_followed"] === 1,
      }));
  }

  setFollowed(chatId: string, isFollowed: boolean): void {
    this.#db
      .prepare(
        "UPDATE chats SET preference = ? WHERE chat_id = ? AND type = 'group'",
      )
      .run(isFollowed ? FOLLOWED : NOT_FOLLOWED, chatId);
  }
}
