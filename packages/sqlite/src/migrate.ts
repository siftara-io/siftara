import type { DatabaseSync } from "node:sqlite";
import { inTransaction } from "./transaction.ts";

/** Runs the steps this database has not had yet, in order, once each. */
export function migrate(db: DatabaseSync, steps: readonly string[]): void {
  const current = Number(
    db.prepare("PRAGMA user_version").get()?.["user_version"],
  );
  if (current > steps.length) {
    throw new Error(
      "This data was written by a newer version of Siftara. Update the app.",
    );
  }
  steps.slice(current).forEach((sql, index) => {
    inTransaction(db, () => {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${String(current + index + 1)}`);
    });
  });
}
