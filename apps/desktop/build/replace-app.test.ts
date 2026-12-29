import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { copyBeside, isSiftara, lockOwner, swapIn } from "./replace-app.ts";

let folder: string;
let installed: string;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  installed = path.join(folder, "Applications", "Siftara.app");
  mkdirSync(path.dirname(installed));
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

function build(version: string): string {
  const app = path.join(folder, `built-${version}`);
  mkdirSync(app);
  writeFileSync(path.join(app, "version"), version);
  // Mac apps contain relative links, and their signature covers them.
  symlinkSync("version", path.join(app, "current"));
  return app;
}
const version = () => readFileSync(path.join(installed, "version"), "utf8");

test("installs the first time, and replaces it after that", () => {
  swapIn(copyBeside(build("1"), installed), installed);
  expect(version()).toBe("1");
  swapIn(copyBeside(build("2"), installed), installed);
  expect(version()).toBe("2");
  expect(readlinkSync(path.join(installed, "current"))).toBe("version");
  expect(readdirSync(path.dirname(installed))).toEqual(["Siftara.app"]);
});

test("a copy left behind by an interrupted update does no harm", () => {
  const app = build("1");
  mkdirSync(`${installed}.new`);
  writeFileSync(`${installed}.new/leftover`, "");
  swapIn(copyBeside(app, installed), installed);
  expect(existsSync(path.join(installed, "leftover"))).toBe(false);
});

test("keeps the old version when the new one cannot be put in place", () => {
  swapIn(copyBeside(build("1"), installed), installed);
  expect(() => {
    swapIn(path.join(folder, "missing"), installed);
  }).toThrow();
  expect(version()).toBe("1");
});

test("finds the copy that is running", () => {
  expect(lockOwner(folder)).toBeUndefined();
  symlinkSync("My-Mac.local-4321", path.join(folder, "SingletonLock"));
  expect(lockOwner(folder)).toBe(4321);
});

test.each([
  ["/Applications/Siftara.app/Contents/MacOS/Siftara", true],
  ["/code/node_modules/Electron.app/Contents/MacOS/Electron", true],
  ["/Applications/Notes.app/Contents/MacOS/Notes", false],
  ["", false],
])("would stop %s: %s", (command, expected) => {
  expect(isSiftara(command)).toBe(expected);
});
