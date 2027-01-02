import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openDatabase } from "./database.ts";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

test("creates a table for every kind of record", () => {
  const db = openDatabase(folder);
  const tables = db.prepare(
    "SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name",
  );
  expect(tables.all().map((row) => row["name"])).toEqual([
    "blocked_people",
    "chats",
    "classifications",
    "contacts",
    "corrections",
    "mark_read_settings",
    "messages",
    "read_requests",
    "runs",
    "user_profile",
  ]);
  db.close();
});
