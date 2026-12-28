import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync, SQLOutputValue } from "node:sqlite";
import { inTransaction, openPrivateDatabase } from "@siftara/sqlite";
import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type SignalDataSet,
  type SignalDataTypeMap,
  type SignalKeyStore,
} from "baileys";
import { SessionLockedError, type KeyProtector } from "./key-protector.ts";
import { ValueCipher } from "./value-cipher.ts";

type KeyType = keyof SignalDataTypeMap;

const FILE_NAME = "session.sqlite";
const KEY_LENGTH = 32;
const CREDENTIALS = ["credentials", "own"] as const;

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

/** Keeps the WhatsApp session, encrypted. See docs/decisions/0006-session-encryption.md. */
export class SessionStore {
  readonly #db: DatabaseSync;
  readonly #cipher: ValueCipher;
  readonly keys: Required<SignalKeyStore>;

  private constructor(db: DatabaseSync, cipher: ValueCipher) {
    this.#db = db;
    this.#cipher = cipher;
    this.keys = this.#createKeyStore();
  }

  /** Throws SessionLockedError, leaving the session as it was, if its key cannot be unlocked. */
  static async open(
    folder: string,
    protector: KeyProtector,
  ): Promise<SessionStore> {
    const db = openPrivateDatabase(folder, FILE_NAME, migrations);
    try {
      return new SessionStore(
        db,
        new ValueCipher(await loadKey(db, protector)),
      );
    } catch (error) {
      db.close();
      throw error;
    }
  }

  /** Returns new, unlinked credentials if none were saved. */
  loadCredentials(): AuthenticationCreds {
    const saved = this.#read(...CREDENTIALS);
    return saved === undefined
      ? initAuthCreds()
      : (saved as AuthenticationCreds);
  }

  saveCredentials(credentials: AuthenticationCreds): void {
    this.#write(...CREDENTIALS, credentials);
  }

  forgetSession(): void {
    this.#db.exec("DELETE FROM session_values");
  }

  close(): void {
    if (this.#db.isOpen) this.#db.close();
  }

  #createKeyStore(): Required<SignalKeyStore> {
    const store = {
      get: <T extends KeyType>(type: T, ids: string[]) => {
        const found: Record<string, SignalDataTypeMap[T]> = {};
        for (const id of ids) {
          const value = this.#read(type, id);
          if (value !== undefined) found[id] = restore(type, value);
        }
        return found;
      },
      set: (data: SignalDataSet) => {
        inTransaction(this.#db, () => {
          for (const [type, values] of Object.entries(data)) {
            for (const [id, value] of Object.entries(values)) {
              if (value === null) this.#delete(type, id);
              else this.#write(type, id, value);
            }
          }
        });
      },
      clear: () => {
        this.#db
          .prepare("DELETE FROM session_values WHERE type <> ?")
          .run(CREDENTIALS[0]);
      },
      list: <T extends KeyType>(type: T) => this.#list(type),
      listIds: (type: KeyType) => this.#listIds(type),
    };
    return store;
  }

  // eslint-disable-next-line @typescript-eslint/require-await -- Baileys expects an async iterator
  async *#listIds(type: KeyType): AsyncGenerator<string> {
    const rows = this.#db
      .prepare("SELECT id FROM session_values WHERE type = ?")
      .all(type);
    for (const row of rows) yield String(row["id"]);
  }

  async *#list<T extends KeyType>(
    type: T,
  ): AsyncGenerator<readonly [string, SignalDataTypeMap[T]]> {
    for await (const id of this.#listIds(type)) {
      const value = this.#read(type, id);
      if (value !== undefined) yield [id, restore(type, value)];
    }
  }

  #read(type: string, id: string): unknown {
    const row = this.#db
      .prepare("SELECT encrypted FROM session_values WHERE type = ? AND id = ?")
      .get(type, id);
    if (!row) return undefined;
    const json = this.#cipher.decrypt(
      toBytes(row["encrypted"]),
      label(type, id),
    );
    return JSON.parse(json, BufferJSON.reviver) as unknown;
  }

  #write(type: string, id: string, value: unknown): void {
    const json = JSON.stringify(value, BufferJSON.replacer);
    this.#db
      .prepare(
        `INSERT INTO session_values (type, id, encrypted) VALUES (?, ?, ?)
         ON CONFLICT DO UPDATE SET encrypted = excluded.encrypted`,
      )
      .run(type, id, this.#cipher.encrypt(json, label(type, id)));
  }

  #delete(type: string, id: string): void {
    this.#db
      .prepare("DELETE FROM session_values WHERE type = ? AND id = ?")
      .run(type, id);
  }
}

/** Answers without unlocking the session, so it never brings up a Keychain prompt. */
export function hasSavedSession(folder: string): boolean {
  if (!existsSync(path.join(folder, FILE_NAME))) return false;
  const db = openPrivateDatabase(folder, FILE_NAME, migrations);
  try {
    const saved = db.prepare("SELECT 1 FROM session_values WHERE type = ?");
    return saved.get(CREDENTIALS[0]) !== undefined;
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
    throw new SessionLockedError(error);
  }
}

const label = (type: string, id: string) => JSON.stringify([type, id]);

function toBytes(value: SQLOutputValue | undefined): Uint8Array {
  if (value instanceof Uint8Array) return value;
  throw new Error("The session database holds an unexpected value");
}

/** Values are saved as JSON, but Baileys needs this type back as a protocol object. */
function restore<T extends KeyType>(
  type: T,
  value: unknown,
): SignalDataTypeMap[T] {
  const restored =
    type === "app-state-sync-key"
      ? proto.Message.AppStateSyncKeyData.fromObject(value as object)
      : value;
  return restored as SignalDataTypeMap[T];
}
