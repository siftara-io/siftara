import type { DatabaseSync } from "node:sqlite";
import type { MessageRef } from "@siftara/core";
import { inTransaction } from "@siftara/sqlite";
import type { MarkReadSettings } from "../mark-read/settings.ts";
import { toMessage } from "./rows.ts";

export interface ReadRequest {
  id: number;
  ref: MessageRef;
}

/** Whether the user wants this for the kind of chat a message is in. */
const IS_WANTED = "iif(type = 'group', for_groups, for_personal) = 1";

/** An edit by the sender takes a message out of the done ones, and then it is unread again. */
const WAITING = `read_requests JOIN messages ON messages.id = message_id
  WHERE status = 'waiting' AND done_at IS NOT NULL`;

/** Which messages to mark as read in WhatsApp, and whether that has been sent. */
export class ReadRequestStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  get settings(): MarkReadSettings {
    const row = this.#db
      .prepare("SELECT for_personal, for_groups FROM mark_read_settings")
      .get();
    return {
      personal: row?.["for_personal"] === 1,
      groups: row?.["for_groups"] === 1,
    };
  }

  /** What is still waiting but no longer wanted is dropped. */
  saveSettings({ personal, groups }: MarkReadSettings): void {
    inTransaction(this.#db, () => {
      this.#db
        .prepare(
          "UPDATE mark_read_settings SET for_personal = ?, for_groups = ?",
        )
        .run(Number(personal), Number(groups));
      this.#db.exec(
        `DELETE FROM read_requests WHERE status = 'waiting' AND message_id NOT IN (
           SELECT messages.id FROM messages JOIN chats USING (source, chat_id)
           JOIN mark_read_settings WHERE ${IS_WANTED}
         )`,
      );
    });
  }

  /** Skips the user's own messages, and chats where this is off. */
  add(messageIds: readonly number[]): void {
    const insert = this.#db.prepare(
      `INSERT INTO read_requests (message_id, requested_at, status)
       SELECT messages.id, ?, 'waiting' FROM messages
       JOIN chats USING (source, chat_id) JOIN mark_read_settings
       WHERE messages.id = ? AND from_me = 0 AND ${IS_WANTED}`,
    );
    const now = Date.now();
    inTransaction(this.#db, () => {
      for (const id of messageIds) insert.run(now, id);
    });
  }

  /** Has no effect on what was already sent. */
  withdraw(messageIds: readonly number[]): void {
    const remove = this.#db.prepare(
      "DELETE FROM read_requests WHERE message_id = ? AND status = 'waiting'",
    );
    inTransaction(this.#db, () => {
      for (const id of messageIds) remove.run(id);
    });
  }

  firstWaitingSince(): number | null {
    const row = this.#db
      .prepare(`SELECT min(requested_at) AS first FROM ${WAITING}`)
      .get();
    const first = row?.["first"];
    return typeof first === "number" ? first : null;
  }

  /** The ones requested at this time or before. */
  waitingSince(time: number): ReadRequest[] {
    return this.#db
      .prepare(
        `SELECT messages.*, read_requests.id AS request_id FROM ${WAITING}
         AND requested_at <= ? ORDER BY read_requests.id`,
      )
      .all(time)
      .map((row) => ({
        id: Number(row["request_id"]),
        ref: toMessage(row).ref,
      }));
  }

  markSent(requestIds: readonly number[]): void {
    const update = this.#db.prepare(
      "UPDATE read_requests SET status = 'sent' WHERE id = ?",
    );
    inTransaction(this.#db, () => {
      for (const id of requestIds) update.run(id);
    });
  }
}
