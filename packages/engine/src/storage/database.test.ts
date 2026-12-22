import { chmodSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openDatabase } from "./database.ts";
import { migrate, migrations } from "./migrations.ts";

let root: string;
let folder: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "siftara-"));
  folder = path.join(root, "data");
});
afterEach(() => {
  rmSync(root, { recursive: true });
});

const permissions = (file: string) => statSync(file).mode & 0o777;
const version = (db: DatabaseSync) =>
  db.prepare("PRAGMA user_version").get()?.["user_version"];

test("creates a table for every kind of record", () => {
  const db = openDatabase(folder);
  const tables = db.prepare(
    "SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name",
  );
  expect(tables.all().map((row) => row["name"])).toEqual([
    "chats",
    "classifications",
    "corrections",
    "messages",
    "read_requests",
    "runs",
  ]);
  db.close();
});

test("only the owner can open the folder and its files", () => {
  const db = openDatabase(folder);
  expect(permissions(folder)).toBe(0o700);
  for (const file of [
    "siftara.sqlite",
    "siftara.sqlite-wal",
    "siftara.sqlite-shm",
  ]) {
    expect(permissions(path.join(folder, file))).toBe(0o600);
  }
  db.close();
});

test("tightens permissions that were loosened", () => {
  openDatabase(folder).close();
  const file = path.join(folder, "siftara.sqlite");
  chmodSync(file, 0o644);
  chmodSync(folder, 0o755);
  openDatabase(folder).close();
  expect([permissions(folder), permissions(file)]).toEqual([0o700, 0o600]);
});

test("applies only the migrations that are missing", () => {
  const db = new DatabaseSync(":memory:");
  migrate(db, ["CREATE TABLE a (x)"]);
  migrate(db, ["CREATE TABLE a (x)", "CREATE TABLE b (x)"]);
  expect(version(db)).toBe(2);
});

test("a failed migration leaves nothing half done", () => {
  const db = new DatabaseSync(":memory:");
  expect(() => {
    migrate(db, ["CREATE TABLE a (x)", "CREATE TABLE b (x); NOT SQL"]);
  }).toThrow();
  expect(version(db)).toBe(1);
  expect(db.prepare("SELECT name FROM sqlite_schema").all()).toHaveLength(1);
});

test("refuses a database written by a newer version of the app", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`PRAGMA user_version = ${String(migrations.length + 1)}`);
  expect(() => {
    migrate(db, migrations);
  }).toThrow(/newer version/);
});
