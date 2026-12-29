import type { DatabaseSync } from "node:sqlite";
import { userProfileSchema, type UserProfile } from "../classify/input.ts";

export class ProfileStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  get(): UserProfile | null {
    const row = this.#db
      .prepare("SELECT name, preferences FROM user_profile")
      .get();
    return row ? userProfileSchema.parse({ ...row }) : null;
  }

  save({ name, preferences }: UserProfile): void {
    this.#db
      .prepare(
        `INSERT INTO user_profile (id, name, preferences) VALUES (1, ?, ?)
         ON CONFLICT DO UPDATE SET name = excluded.name, preferences = excluded.preferences`,
      )
      .run(name, preferences);
  }
}
