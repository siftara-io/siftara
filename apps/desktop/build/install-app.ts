import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { copyBeside, isSiftara, lockOwner, swapIn } from "./replace-app.ts";

const desktop = path.resolve(import.meta.dirname, "..");
const INSTALLED = "/Applications/Siftara.app";
const DATA = path.join(homedir(), "Library/Application Support/Siftara");
const LONGEST_QUIT_MS = 15_000;

if (process.platform !== "darwin") throw new Error("Siftara needs a Mac");

const version = `0.1.${run("git", ["rev-list", "--count", "HEAD"])}`;
console.log(`Building Siftara ${version}…`);
const app = buildApp(version);
const copy = copyBeside(app, INSTALLED);
// Checked while the old version is still in place.
run("codesign", ["--verify", "--deep", "--strict", copy]);
await quitSiftara();
swapIn(copy, INSTALLED);
run("open", [INSTALLED]);
console.log(`Siftara ${version} is installed in Applications and open.`);
console.log("If macOS asks for the Keychain, enter your Mac password.");

function buildApp(version: string): string {
  const isArm = process.arch === "arm64";
  run("pnpm", ["exec", "electron-vite", "build"]);
  run("pnpm", [
    "exec",
    "electron-builder",
    "--mac",
    "dir",
    isArm ? "--arm64" : "--x64",
    "--publish",
    "never",
    `-c.extraMetadata.version=${version}`,
  ]);
  return path.join(desktop, "dist", isArm ? "mac-arm64" : "mac", "Siftara.app");
}

/** Asks politely, so that Siftara can leave WhatsApp properly. It is never forced. */
async function quitSiftara(): Promise<void> {
  const owner = lockOwner(DATA);
  if (!owner || !isRunning(owner)) return;
  console.log("Closing the running copy of Siftara…");
  process.kill(owner, "SIGTERM");
  const deadline = Date.now() + LONGEST_QUIT_MS;
  while (isRunning(owner)) {
    if (Date.now() > deadline)
      throw new Error("Siftara is still open. Quit it, then try again.");
    await wait(200);
  }
}

function isRunning(id: number): boolean {
  const { stdout } = spawnSync("ps", ["-o", "comm=", "-p", String(id)], {
    encoding: "utf8",
  });
  return isSiftara(stdout.trim());
}

/** Returns what the command printed, and shows it only on failure. */
function run(command: string, input: string[]): string {
  const { status, stdout, stderr } = spawnSync(command, input, {
    cwd: desktop,
    encoding: "utf8",
  });
  if (status === 0) return stdout.trim();
  throw new Error(`${command} failed.\n${stdout}\n${stderr}`);
}
