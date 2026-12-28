import { chmodSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openPrivateDatabase } from "./private-database.ts";

let root: string;
let folder: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "siftara-"));
  folder = path.join(root, "data");
});
afterEach(() => {
  rmSync(root, { recursive: true });
});

const open = () =>
  openPrivateDatabase(folder, "test.sqlite", ["CREATE TABLE a (x)"]);
const permissions = (file: string) => statSync(file).mode & 0o777;

test("only the owner can open the folder and its files", () => {
  const db = open();
  expect(permissions(folder)).toBe(0o700);
  for (const file of ["test.sqlite", "test.sqlite-wal", "test.sqlite-shm"]) {
    expect(permissions(path.join(folder, file))).toBe(0o600);
  }
  db.close();
});

test("tightens permissions that were loosened", () => {
  open().close();
  const file = path.join(folder, "test.sqlite");
  chmodSync(file, 0o644);
  chmodSync(folder, 0o755);
  open().close();
  expect([permissions(folder), permissions(file)]).toEqual([0o700, 0o600]);
});
