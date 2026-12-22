import type { DatabaseSync } from "node:sqlite";
import { inTransaction } from "./transaction.ts";

/** Applied in order, once each. Never edit a released migration: add a new one. */
export const migrations: readonly string[] = [
  `
  CREATE TABLE chats (
    source TEXT NOT NULL,
    chat_id TEXT NOT NULL,
    name TEXT,
    type TEXT NOT NULL,
    preference TEXT NOT NULL DEFAULT 'automatic',
    PRIMARY KEY (source, chat_id)
  ) STRICT;

  CREATE TABLE messages (
    id INTEGER PRIMARY KEY,
    source TEXT NOT NULL,
    chat_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    external_id TEXT NOT NULL,
    sender_name TEXT,
    sent_at INTEGER NOT NULL,
    from_me INTEGER NOT NULL,
    content TEXT NOT NULL,
    reply_to_external_id TEXT,
    mentions_me INTEGER NOT NULL,
    replies_to_me INTEGER NOT NULL,
    is_read INTEGER NOT NULL,
    UNIQUE (source, chat_id, sender_id, external_id),
    FOREIGN KEY (source, chat_id) REFERENCES chats ON DELETE CASCADE
  ) STRICT;
  CREATE INDEX messages_by_time ON messages (source, chat_id, sent_at);

  CREATE TABLE runs (
    id INTEGER PRIMARY KEY,
    started_at INTEGER NOT NULL,
    finished_at INTEGER,
    model TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    message_count INTEGER NOT NULL DEFAULT 0,
    error TEXT
  ) STRICT;

  CREATE TABLE classifications (
    id INTEGER PRIMARY KEY,
    message_id INTEGER NOT NULL REFERENCES messages ON DELETE CASCADE,
    run_id INTEGER NOT NULL REFERENCES runs ON DELETE CASCADE,
    label TEXT NOT NULL,
    category TEXT NOT NULL,
    reason TEXT NOT NULL,
    confidence REAL NOT NULL,
    decided_by TEXT NOT NULL,
    UNIQUE (message_id, run_id)
  ) STRICT;
  CREATE INDEX classifications_by_run ON classifications (run_id);

  CREATE TABLE corrections (
    message_id INTEGER PRIMARY KEY REFERENCES messages ON DELETE CASCADE,
    label TEXT NOT NULL,
    corrected_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE read_requests (
    id INTEGER PRIMARY KEY,
    message_id INTEGER NOT NULL REFERENCES messages ON DELETE CASCADE,
    requested_at INTEGER NOT NULL,
    status TEXT NOT NULL,
    error TEXT
  ) STRICT;
  CREATE INDEX read_requests_by_message ON read_requests (message_id);
  `,
];

export function migrate(db: DatabaseSync, steps: readonly string[]): void {
  const current = Number(
    db.prepare("PRAGMA user_version").get()?.["user_version"],
  );
  if (current > steps.length) {
    throw new Error(
      "This data was written by a newer version of Siftara. Update the app.",
    );
  }
  steps.slice(current).forEach((sql, index) => {
    inTransaction(db, () => {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${String(current + index + 1)}`);
    });
  });
}
