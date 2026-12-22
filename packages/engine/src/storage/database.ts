import { chmodSync, closeSync, mkdirSync, openSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrate, migrations } from "./migrations.ts";

const OWNER_ONLY_FOLDER = 0o700;
const OWNER_ONLY_FILE = 0o600;

/** Opens the database in a folder used only by Siftara, creating both if needed. */
export function openDatabase(folder: string): DatabaseSync {
  const file = path.join(folder, "siftara.sqlite");
  makePrivate(folder, file);

  const db = new DatabaseSync(file);
  try {
    // secure_delete overwrites deleted messages instead of leaving their text in the file.
    db.exec(
      "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;",
    );
    migrate(db, migrations);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

/** Done before SQLite opens the file, because SQLite copies its permissions to its helper files. */
function makePrivate(folder: string, file: string): void {
  mkdirSync(folder, { recursive: true, mode: OWNER_ONLY_FOLDER });
  chmodSync(folder, OWNER_ONLY_FOLDER);
  closeSync(openSync(file, "a", OWNER_ONLY_FILE));
  chmodSync(file, OWNER_ONLY_FILE);
}
