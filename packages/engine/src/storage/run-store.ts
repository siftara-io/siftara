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
}

export interface UnsortedMessage extends SavedMessage {
  /** Exactly as saved, to notice a change made while it is being sorted. */
  savedContent: string;
  chatPreference: ChatPreference;
}

export interface SortedMessage extends SavedMessage {
  classification: Classification;
}

/** Private chats are always shown, so only groups are sorted. */
const PERSONAL = `messages JOIN chats USING (source, chat_id)
  WHERE type = 'private' AND from_me = 0 AND done_at IS NULL`;

/** The user's own messages are never sorted, only used to understand the others. */
const UNSORTED = `messages JOIN chats USING (source, chat_id)
  WHERE type = 'group' AND from_me = 0 AND done_at IS NULL AND NOT EXISTS (
    SELECT 1 FROM classifications WHERE message_id = messages.id
  )`;

/** Earlier versions also labelled private messages. */
const LABELLED = `classifications
  JOIN messages ON messages.id = message_id
  JOIN chats USING (source, chat_id)
  WHERE type = 'group' AND label = ? AND done_at IS NULL`;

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
    const row = this.#db.prepare(`SELECT count(*) AS n FROM ${UNSORTED}`).get();
    return Number(row?.["n"]);
  }

  /** The newest one, so that what matters now is sorted first. */
  nextUnsorted(): UnsortedMessage | undefined {
    const row = this.#db
      .prepare(
        `SELECT messages.*, name, type, phone, preference
         FROM ${UNSORTED} ORDER BY sent_at DESC, id DESC LIMIT 1`,
      )
      .get();
    if (!row) return undefined;
    const chatPreference = chatPreferenceSchema.parse(row["preference"]);
    const savedContent = String(row["content"]);
    return { ...toSaved(row), savedContent, chatPreference };
  }

  saved(messageId: number): SavedMessage | undefined {
    const row = this.#db
      .prepare(
        `SELECT messages.*, name, type, phone
         FROM messages JOIN chats USING (source, chat_id)
         WHERE messages.id = ?`,
      )
      .get(messageId);
    return row && toSaved(row);
  }

  /** The messages just before this one in its chat, oldest first. */
  messagesBefore(id: number, count: number): Message[] {
    return this.#db
      .prepare(
        `SELECT earlier.* FROM messages AS earlier
         JOIN messages AS this USING (source, chat_id)
         WHERE this.id = ? AND (earlier.sent_at, earlier.id) < (this.sent_at, this.id)
         ORDER BY earlier.sent_at DESC, earlier.id DESC LIMIT ?`,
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
    const row = this.#db
      .prepare(`SELECT count(*) AS n FROM ${LABELLED}`)
      .get(label);
    return Number(row?.["n"]);
  }

  /** Newest first. */
  labelled(label: Label, limit: number): SortedMessage[] {
    return this.#db
      .prepare(
        `SELECT messages.*, name, type, phone, label, category, reason, confidence, decided_by
         FROM ${LABELLED} ORDER BY sent_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(label, limit)
      .map((row) => ({
        ...toSaved(row),
        classification: toClassification(row),
      }));
  }

  /** Only for the user's own lists. Nothing changes in WhatsApp. */
  setDone(messageIds: readonly number[], isDone: boolean): void {
    const update = this.#db.prepare(
      "UPDATE messages SET done_at = ? WHERE id = ?",
    );
    const doneAt = isDone ? Date.now() : null;
    inTransaction(this.#db, () => {
      for (const id of messageIds) update.run(doneAt, id);
    });
  }

  countDone(): number {
    const row = this.#db
      .prepare("SELECT count(*) AS n FROM messages WHERE done_at IS NOT NULL")
      .get();
    return Number(row?.["n"]);
  }

  /** The last one marked comes first. */
  done(limit: number): SavedMessage[] {
    return this.#db
      .prepare(
        `SELECT messages.*, name, type, phone
         FROM messages JOIN chats USING (source, chat_id)
         WHERE done_at IS NOT NULL
         ORDER BY done_at DESC, sent_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(limit)
      .map(toSaved);
  }

  countPersonal(): number {
    const row = this.#db.prepare(`SELECT count(*) AS n FROM ${PERSONAL}`).get();
    return Number(row?.["n"]);
  }

  /** Newest first. */
  personal(limit: number): SavedMessage[] {
    return this.#db
      .prepare(
        `SELECT messages.*, name, type, phone
         FROM ${PERSONAL} ORDER BY sent_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(limit)
      .map(toSaved);
  }
}

function toSaved(row: Row): SavedMessage {
  return { id: Number(row["id"]), message: toMessage(row), chat: toChat(row) };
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
