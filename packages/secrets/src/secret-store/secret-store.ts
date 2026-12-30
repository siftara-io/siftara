import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync, SQLOutputValue } from "node:sqlite";
import { inTransaction, openPrivateDatabase } from "@siftara/sqlite";
import { SecretsLockedError, type KeyProtector } from "../key-protector.ts";
import { ValueCipher } from "../value-cipher/value-cipher.ts";

const KEY_LENGTH = 32;

/** The names date from when only the WhatsApp session was kept this way. */
const migrations = [
  `
  CREATE TABLE encryption_key (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    protected_key BLOB NOT NULL
  ) STRICT;

  CREATE TABLE session_values (
    type TEXT NOT NULL,
    id TEXT NOT NULL,
    encrypted BLOB NOT NULL,
    PRIMARY KEY (type, id)
  ) STRICT, WITHOUT ROWID;
  `,
];

/** Keeps texts in a file of their own, encrypted. See docs/decisions/0006-session-encryption.md. */
export class SecretStore {
  readonly #db: DatabaseSync;
  readonly #cipher: ValueCipher;

  private constructor(db: DatabaseSync, cipher: ValueCipher) {
    this.#db = db;
    this.#cipher = cipher;
  }

  /** Throws SecretsLockedError, leaving the secrets as they were, if their key cannot be unlocked. */
  static async open(
    folder: string,
    fileName: string,
    protector: KeyProtector,
  ): Promise<SecretStore> {
    const db = openPrivateDatabase(folder, fileName, migrations);
    try {
      return new SecretStore(db, new ValueCipher(await loadKey(db, protector)));
    } catch (error) {
      db.close();
      throw error;
    }
  }

  read(type: string, id: string): string | undefined {
    const row = this.#db
      .prepare("SELECT encrypted FROM session_values WHERE type = ? AND id = ?")
      .get(type, id);
    return (
      row && this.#cipher.decrypt(toBytes(row["encrypted"]), label(type, id))
    );
  }

  write(type: string, id: string, text: string): void {
    this.#db
      .prepare(
        `INSERT INTO session_values (type, id, encrypted) VALUES (?, ?, ?)
         ON CONFLICT DO UPDATE SET encrypted = excluded.encrypted`,
      )
      .run(type, id, this.#cipher.encrypt(text, label(type, id)));
  }

  delete(type: string, id: string): void {
    this.#db
      .prepare("DELETE FROM session_values WHERE type = ? AND id = ?")
      .run(type, id);
  }

  ids(type: string): string[] {
    return this.#db
      .prepare("SELECT id FROM session_values WHERE type = ?")
      .all(type)
      .map((row) => String(row["id"]));
  }

  clear(): void {
    this.#db.exec("DELETE FROM session_values");
  }

  clearAllExcept(type: string): void {
    this.#db.prepare("DELETE FROM session_values WHERE type <> ?").run(type);
  }

  /** Makes all of the changes or, if one fails, none. */
  together(changes: () => void): void {
    inTransaction(this.#db, changes);
  }

  close(): void {
    if (this.#db.isOpen) this.#db.close();
  }
}

/** Answers without unlocking anything, so it never brings up a Keychain prompt. */
export function hasSecret(
  folder: string,
  fileName: string,
  type: string,
): boolean {
  if (!existsSync(path.join(folder, fileName))) return false;
  const db = openPrivateDatabase(folder, fileName, migrations);
  try {
    const saved = db.prepare("SELECT 1 FROM session_values WHERE type = ?");
    return saved.get(type) !== undefined;
  } finally {
    db.close();
  }
}

async function loadKey(
  db: DatabaseSync,
  protector: KeyProtector,
): Promise<Buffer> {
  const row = db.prepare("SELECT protected_key FROM encryption_key").get();
  if (row) {
    const key = await unlocking(
      protector.unprotect(toBytes(row["protected_key"])),
    );
    return Buffer.from(key, "base64");
  }
  const key = randomBytes(KEY_LENGTH);
  const protectedKey = await unlocking(
    protector.protect(key.toString("base64")),
  );
  db.prepare("INSERT INTO encryption_key VALUES (1, ?)").run(protectedKey);
  return key;
}

async function unlocking<Result>(work: Promise<Result>): Promise<Result> {
  try {
    return await work;
  } catch (error) {
    throw new SecretsLockedError(error);
  }
}

const label = (type: string, id: string) => JSON.stringify([type, id]);

function toBytes(value: SQLOutputValue | undefined): Uint8Array {
  if (value instanceof Uint8Array) return value;
  throw new Error("The database of secrets holds an unexpected value");
}
