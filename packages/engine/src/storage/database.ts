import type { DatabaseSync } from "node:sqlite";
import { openPrivateDatabase } from "@siftara/sqlite";
import { migrations } from "./migrations.ts";

/** Opens the message database in a folder used only by Siftara. */
export function openDatabase(folder: string): DatabaseSync {
  return openPrivateDatabase(folder, "siftara.sqlite", migrations);
}
