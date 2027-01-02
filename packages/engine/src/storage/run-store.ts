import type { DatabaseSync } from "node:sqlite";
import {
  chatPreferenceSchema,
  classificationSchema,
  type Chat,
  type ChatPreference,
  type Classification,
  type Label,
  type Message,
} from "@siftara/core";
import { inTransaction } from "@siftara/sqlite";
import { IS_BLOCKED } from "./block-store/block-store.ts";
import { savedName } from "./contact-store/contact-store.ts";
import { IS_FOLLOWED } from "./group-store/group-store.ts";
import { toChat, toMessage, type Row } from "./rows.ts";

export type RunError = "model-unavailable" | "failed";

export interface FinishedRun {
  finishedAt: number;
  error: RunError | null;
}

export interface SavedMessage {
  id: number;
  message: Message;
  chat: Chat;
  isPinned: boolean;
}

export interface UnsortedMessage extends SavedMessage {
  /** Exactly as saved, to notice a change made while it is being sorted. */
  savedContent: string;
  chatPreference: ChatPreference;
}

export interface SortedMessage extends SavedMessage {
  classification: Classification;
}

const MESSAGES = "messages JOIN chats USING (source, chat_id)";
/** Comes after the saved row, whose own name for the sender it replaces. */
const SENDER_NAME = `coalesce(
  ${savedName("messages.source", "messages.sender_id")}, messages.sender_name
) AS sender_name`;
/** What `toSaved` needs. Names from the user's own contacts come first. */
const SAVED = `messages.*, ${SENDER_NAME}, type, phone, coalesce(
  ${savedName("messages.source", "messages.chat_id")}, chats.name
) AS name`;
const NEWEST_FIRST = "ORDER BY sent_at DESC, messages.id DESC";

/** What belongs in the lists: sent by others, not blocked, and not dealt with yet. */
const WAITING = `from_me = 0 AND done_at IS NULL AND NOT ${IS_BLOCKED}`;

/** Private chats are always shown, so only groups are sorted. Followed groups have their own list. */
const PERSONAL = `${MESSAGES}
  WHERE type = 'private' AND ${WAITING}`;

/** The user's own messages are never sorted, only used to understand the others. */
const UNSORTED = `${MESSAGES}
  WHERE type = 'group' AND ${WAITING}
    AND NOT ${IS_FOLLOWED} AND NOT EXISTS (
      SELECT 1 FROM classifications WHERE message_id = messages.id
    )`;

/** Everything from the groups the user follows, with or without a label. */
const FOLLOWED = `${MESSAGES}
  WHERE type = 'group' AND ${WAITING} AND ${IS_FOLLOWED}`;

/** Earlier versions also labelled private messages. */
const LABELLED = `classifications
  JOIN messages ON messages.id = message_id
  JOIN chats USING (source, chat_id)
  WHERE type = 'group' AND label = ? AND ${WAITING}
    AND NOT ${IS_FOLLOWED}`;

/** Pinned ones are kept out, so that emptying this list never takes them. */
const DONE = `${MESSAGES}
  WHERE done_at IS NOT NULL AND pinned_at IS NULL AND is_erased = 0`;

const PINNED = `${MESSAGES} WHERE pinned_at IS NOT NULL`;

/** Runs, and the labels they gave. */
export class RunStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  start(model: string, promptVersion: string): number {
    const { lastInsertRowid } = this.#db
      .prepare(
        "INSERT INTO runs (started_at, model, prompt_version) VALUES (?, ?, ?)",
      )
      .run(Date.now(), model, promptVersion);
    return Number(lastInsertRowid);
  }

  finish(runId: number, error: RunError | null): void {
    this.#db
      .prepare(
        `UPDATE runs SET finished_at = ?, error = ?,
           message_count = (SELECT count(*) FROM classifications WHERE run_id = runs.id)
         WHERE id = ?`,
      )
      .run(Date.now(), error, runId);
  }

  lastFinished(): FinishedRun | null {
    const row = this.#db
      .prepare(
        `SELECT finished_at, error FROM runs
         WHERE finished_at IS NOT NULL ORDER BY id DESC LIMIT 1`,
      )
      .get();
    if (!row) return null;
    const error = row["error"] as RunError | null;
    return { finishedAt: Number(row["finished_at"]), error };
  }

  countUnsorted(): number {
    return this.#count(UNSORTED);
  }

  /** The newest one, so that what matters now is sorted first. */
  nextUnsorted(): UnsortedMessage | undefined {
    const row = this.#db
      .prepare(
        `SELECT ${SAVED}, preference FROM ${UNSORTED} ${NEWEST_FIRST} LIMIT 1`,
      )
      .get();
    if (!row) return undefined;
    const chatPreference = chatPreferenceSchema.parse(row["preference"]);
    const savedContent = String(row["content"]);
    return { ...toSaved(row), savedContent, chatPreference };
  }

  saved(messageId: number): SavedMessage | undefined {
    const row = this.#db
      .prepare(`SELECT ${SAVED} FROM ${MESSAGES} WHERE messages.id = ?`)
      .get(messageId);
    return row && toSaved(row);
  }

  /** The messages just before this one in its chat, oldest first. Without those of blocked people. */
  messagesBefore(id: number, count: number): Message[] {
    return this.#db
      .prepare(
        `SELECT messages.*, ${SENDER_NAME} FROM messages
         JOIN messages AS this USING (source, chat_id)
         WHERE this.id = ? AND messages.is_erased = 0
           AND NOT ${IS_BLOCKED}
           AND (messages.sent_at, messages.id) < (this.sent_at, this.id)
         ORDER BY messages.sent_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(id, count)
      .map(toMessage)
      .reverse();
  }

  /** Does nothing if the message was changed while it was being sorted. */
  saveLabel(
    runId: number,
    { id, savedContent }: Pick<UnsortedMessage, "id" | "savedContent">,
    { label, category, reason, confidence, decidedBy }: Classification,
  ): void {
    this.#db
      .prepare(
        `INSERT INTO classifications
           (message_id, run_id, label, category, reason, confidence, decided_by)
         SELECT id, ?, ?, ?, ?, ?, ? FROM messages WHERE id = ? AND content = ?`,
      )
      .run(
        runId,
        label,
        category,
        reason,
        confidence,
        decidedBy,
        id,
        savedContent,
      );
  }

  countLabelled(label: Label): number {
    return this.#count(LABELLED, label);
  }

  /** Newest first. */
  labelled(label: Label, limit: number): SortedMessage[] {
    return this.#db
      .prepare(
        `SELECT ${SAVED}, label, category, reason, confidence, decided_by
         FROM ${LABELLED} ${NEWEST_FIRST} LIMIT ?`,
      )
      .all(label, limit)
      .map((row) => ({
        ...toSaved(row),
        classification: toClassification(row),
      }));
  }

  /** Only for the user's own lists. Telling WhatsApp is left to `ReadMarker`. */
  setDone(messageIds: readonly number[], isDone: boolean): void {
    const update = this.#db.prepare(
      "UPDATE messages SET done_at = ? WHERE id = ? AND is_erased = 0",
    );
    const doneAt = isDone ? Date.now() : null;
    inTransaction(this.#db, () => {
      for (const id of messageIds) update.run(doneAt, id);
    });
  }

  /**
   * Erases what the done messages said, who sent them and everything derived from that.
   * Their IDs stay, so that WhatsApp sending them again does not make them new.
   */
  eraseDone(): void {
    const done = `SELECT messages.id FROM ${DONE}`;
    inTransaction(this.#db, () => {
      this.#db.exec(`
        DELETE FROM classifications WHERE message_id IN (${done});
        DELETE FROM corrections WHERE message_id IN (${done});
        UPDATE messages SET is_erased = 1, sender_name = NULL,
          content = '{"kind":"deleted"}' WHERE id IN (${done});
      `);
    });
    // Recent changes are also in a separate file, which would keep the old text for a while.
    this.#db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  }

  countDone(): number {
    return this.#count(DONE);
  }

  /** The last one marked comes first. */
  done(limit: number): SavedMessage[] {
    return this.#db
      .prepare(
        `SELECT ${SAVED} FROM ${DONE}
         ORDER BY done_at DESC, sent_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(limit)
      .map(toSaved);
  }

  setPinned(messageId: number, isPinned: boolean): void {
    this.#db
      .prepare(
        "UPDATE messages SET pinned_at = ? WHERE id = ? AND is_erased = 0",
      )
      .run(isPinned ? Date.now() : null, messageId);
  }

  countPinned(): number {
    return this.#count(PINNED);
  }

  /** The last one pinned comes first. */
  pinned(limit: number): SavedMessage[] {
    return this.#db
      .prepare(
        `SELECT ${SAVED} FROM ${PINNED}
         ORDER BY pinned_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(limit)
      .map(toSaved);
  }

  countPersonal(): number {
    return this.#count(PERSONAL);
  }

  /** Newest first. */
  personal(limit: number): SavedMessage[] {
    return this.#db
      .prepare(`SELECT ${SAVED} FROM ${PERSONAL} ${NEWEST_FIRST} LIMIT ?`)
      .all(limit)
      .map(toSaved);
  }

  countFollowed(): number {
    return this.#count(FOLLOWED);
  }

  /** Newest first. */
  followed(limit: number): SavedMessage[] {
    return this.#db
      .prepare(`SELECT ${SAVED} FROM ${FOLLOWED} ${NEWEST_FIRST} LIMIT ?`)
      .all(limit)
      .map(toSaved);
  }

  #count(from: string, ...values: string[]): number {
    const row = this.#db
      .prepare(`SELECT count(*) AS n FROM ${from}`)
      .get(...values);
    return Number(row?.["n"]);
  }
}

function toSaved(row: Row): SavedMessage {
  return {
    id: Number(row["id"]),
    message: toMessage(row),
    chat: toChat(row),
    isPinned: row["pinned_at"] !== null,
  };
}

function toClassification(row: Row): Classification {
  return classificationSchema.parse({
    label: row["label"],
    category: row["category"],
    reason: row["reason"],
    confidence: row["confidence"],
    decidedBy: row["decided_by"],
  });
}
