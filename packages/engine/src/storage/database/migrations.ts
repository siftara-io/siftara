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
  `
  CREATE TABLE user_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    preferences TEXT NOT NULL
  ) STRICT;
  CREATE INDEX classifications_by_message ON classifications (message_id);
  `,
  "ALTER TABLE chats ADD COLUMN phone TEXT",
  "ALTER TABLE messages ADD COLUMN done_at INTEGER",
  `
  CREATE TABLE mark_read_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    for_personal INTEGER NOT NULL,
    for_groups INTEGER NOT NULL
  ) STRICT;
  INSERT INTO mark_read_settings VALUES (1, 1, 1);
  `,
  "ALTER TABLE messages ADD COLUMN is_erased INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE messages ADD COLUMN pinned_at INTEGER",
  `
  CREATE TABLE contacts (
    source TEXT NOT NULL,
    contact_id TEXT NOT NULL,
    name TEXT NOT NULL,
    PRIMARY KEY (source, contact_id)
  ) STRICT;
  `,
  `
  CREATE TABLE blocked_people (
    id INTEGER PRIMARY KEY,
    source TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    name TEXT NOT NULL,
    UNIQUE (source, sender_id)
  ) STRICT;
  `,
];
