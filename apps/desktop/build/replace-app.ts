import { cpSync, existsSync, readlinkSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

/** Copies first, because that is slow and can fail while the old version is still in place. */
export function copyBeside(app: string, installed: string): string {
  const copy = `${installed}.new`;
  rmSync(copy, { recursive: true, force: true });
  cpSync(app, copy, { recursive: true, verbatimSymlinks: true });
  return copy;
}

/** Puts the old version back if anything goes wrong. */
export function swapIn(copy: string, installed: string): void {
  const old = `${installed}.old`;
  rmSync(old, { recursive: true, force: true });
  if (existsSync(installed)) renameSync(installed, old);
  try {
    renameSync(copy, installed);
  } catch (error) {
    if (existsSync(old)) renameSync(old, installed);
    throw error;
  }
  rmSync(old, { recursive: true, force: true });
}

/** The process that uses this data folder. Electron keeps it in a link named "computer-process". */
export function lockOwner(dataFolder: string): number | undefined {
  try {
    const owner = readlinkSync(path.join(dataFolder, "SingletonLock"));
    return Number(/-(\d+)$/.exec(owner)?.[1]) || undefined;
  } catch {
    return undefined;
  }
}

/** After a crash the lock stays, and its number may belong to another program by now. */
export function isSiftara(command: string): boolean {
  return /\/(Siftara|Electron)\.app\/Contents\/MacOS\/\1$/.test(command);
}
