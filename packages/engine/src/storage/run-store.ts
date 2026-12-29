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
import { toChat, toMessage, type Row } from "./rows.ts";

export type RunError = "model-unavailable" | "failed";

export interface FinishedRun {
  finishedAt: number;
  error: RunError | null;
}

export interface UnsortedMessage {
  id: number;
  message: Message;
  /** Exactly as saved, to notice a change made while it is being sorted. */
  savedContent: string;
  chat: Chat;
  chatPreference: ChatPreference;
}

export interface SortedMessage {
  id: number;
  message: Message;
  chat: Chat;
  classification: Classification;
}

/** The user's own messages are never sorted, only used to understand the others. */
const UNSORTED = `from_me = 0 AND NOT EXISTS (
  SELECT 1 FROM classifications WHERE message_id = messages.id
)`;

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
    const row = this.#db
      .prepare(`SELECT count(*) AS n FROM messages WHERE ${UNSORTED}`)
      .get();
    return Number(row?.["n"]);
  }

  /** The newest one, so that what matters now is sorted first. */
  nextUnsorted(): UnsortedMessage | undefined {
    const row = this.#db
      .prepare(
        `SELECT messages.*, name, type, phone, preference
         FROM messages JOIN chats USING (source, chat_id)
         WHERE ${UNSORTED} ORDER BY sent_at DESC, id DESC LIMIT 1`,
      )
      .get();
    if (!row) return undefined;
    const chatPreference = chatPreferenceSchema.parse(row["preference"]);
    const savedContent = String(row["content"]);
    return { ...toSaved(row), savedContent, chatPreference };
  }

  chatOf(messageId: number): Chat | undefined {
    const row = this.#db
      .prepare(
        `SELECT chats.* FROM chats JOIN messages USING (source, chat_id)
         WHERE messages.id = ?`,
      )
      .get(messageId);
    return row && toChat(row);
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
      .prepare("SELECT count(*) AS n FROM classifications WHERE label = ?")
      .get(label);
    return Number(row?.["n"]);
  }

  /** Newest first. */
  labelled(label: Label, limit: number): SortedMessage[] {
    return this.#db
      .prepare(
        `SELECT messages.*, name, type, phone, label, category, reason, confidence, decided_by
         FROM classifications
         JOIN messages ON messages.id = message_id
         JOIN chats USING (source, chat_id)
         WHERE label = ? ORDER BY sent_at DESC, messages.id DESC LIMIT ?`,
      )
      .all(label, limit)
      .map((row) => ({
        ...toSaved(row),
        classification: toClassification(row),
      }));
  }
}

function toSaved(row: Row) {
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
