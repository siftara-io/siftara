import { DatabaseSync } from "node:sqlite";
import { expect, test } from "vitest";
import { migrate } from "./migrate.ts";

const version = (db: DatabaseSync) =>
  db.prepare("PRAGMA user_version").get()?.["user_version"];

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
  db.exec("PRAGMA user_version = 2");
  expect(() => {
    migrate(db, ["CREATE TABLE a (x)"]);
  }).toThrow(/newer version/);
});
