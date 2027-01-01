import type { DatabaseSync } from "node:sqlite";
import type { Contact, SourceName } from "@siftara/core";
import { inTransaction } from "@siftara/sqlite";

/** SQL for the name that the user saved for an address, or null. Both arguments are columns. */
export const savedName = (source: string, address: string): string =>
  `(SELECT contacts.name FROM contacts
    WHERE contacts.source = ${source} AND contacts.contact_id = ${address})`;

/** The names in the user's own contacts, by address. */
export class ContactStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  /** A contact without a name is forgotten. */
  save(contacts: readonly Contact[]): void {
    const forget = this.#db.prepare(
      "DELETE FROM contacts WHERE source = ? AND contact_id = ?",
    );
    const save = this.#db.prepare(
      `INSERT INTO contacts (source, contact_id, name) VALUES (?, ?, ?)
       ON CONFLICT DO UPDATE SET name = excluded.name`,
    );
    inTransaction(this.#db, () => {
      for (const { source, ids, name } of contacts)
        for (const id of ids)
          if (name) save.run(source, id, name);
          else forget.run(source, id);
    });
  }

  /** Gives both addresses the saved name that one of them has. */
  join(source: SourceName, id: string, otherId: string): void {
    const copy = this.#db.prepare(
      `INSERT INTO contacts (source, contact_id, name)
       SELECT source, ?, name FROM contacts WHERE source = ? AND contact_id = ?
       ON CONFLICT DO NOTHING`,
    );
    copy.run(id, source, otherId);
    copy.run(otherId, source, id);
  }
}
