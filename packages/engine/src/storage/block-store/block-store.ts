import type { DatabaseSync } from "node:sqlite";
import type { MessageRef } from "@siftara/core";
import { savedName } from "../contact-store/contact-store.ts";

/** Someone whose messages the user does not want to see. */
export interface BlockedPerson {
  id: number;
  name: string;
}

/** SQL that tells whether the sender of a message is blocked. */
export const IS_BLOCKED = `EXISTS (
  SELECT 1 FROM blocked_people AS blocked
  WHERE blocked.source = messages.source AND blocked.sender_id = messages.sender_id
)`;

/** The people blocked in Siftara. WhatsApp has its own list, which this never touches. */
export class BlockStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  /** The name is kept, so that the user still knows who it is once the messages are erased. */
  block({ source, senderId }: MessageRef, name: string): void {
    this.#db
      .prepare(
        `INSERT INTO blocked_people (source, sender_id, name) VALUES (?, ?, ?)
         ON CONFLICT DO NOTHING`,
      )
      .run(source, senderId, name);
  }

  unblock(id: number): void {
    this.#db.prepare("DELETE FROM blocked_people WHERE id = ?").run(id);
  }

  /** The last one blocked comes first. */
  all(): BlockedPerson[] {
    return this.#db
      .prepare(
        `SELECT id, coalesce(
           ${savedName("blocked_people.source", "blocked_people.sender_id")}, name
         ) AS name FROM blocked_people ORDER BY id DESC`,
      )
      .all()
      .map((row) => ({ id: Number(row["id"]), name: String(row["name"]) }));
  }
}
