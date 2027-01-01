/**
 * # Keeps you signed in
 *
 * Saves the secret keys that WhatsApp needs, so you scan the QR code only once. They are locked
 * with a key from the Mac's Keychain. Your messages are saved elsewhere, in the engine.
 */

import { hasSecret, SecretStore, type KeyProtector } from "@siftara/secrets";
import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type SignalDataSet,
  type SignalDataTypeMap,
  type SignalKeyStore,
} from "baileys";

type KeyType = keyof SignalDataTypeMap;

const FILE_NAME = "session.sqlite";
const CREDENTIALS = ["credentials", "own"] as const;
const CONTACTS_FETCHED = ["contacts", "fetched"] as const;
/** The part of the account that WhatsApp keeps in step between devices and that holds the contacts. */
export const CONTACTS_PART = "critical_unblock_low";

/** Keeps the WhatsApp session in the form Baileys expects. */
export class SessionStore {
  readonly #secrets: SecretStore;
  readonly keys: Required<SignalKeyStore>;

  private constructor(secrets: SecretStore) {
    this.#secrets = secrets;
    this.keys = this.#createKeyStore();
  }

  /** Throws SecretsLockedError, leaving the session as it was, if its key cannot be unlocked. */
  static async open(
    folder: string,
    protector: KeyProtector,
  ): Promise<SessionStore> {
    return new SessionStore(
      await SecretStore.open(folder, FILE_NAME, protector),
    );
  }

  /** Returns new, unlinked credentials if none were saved. */
  loadCredentials(): AuthenticationCreds {
    const saved = this.#read(...CREDENTIALS);
    return saved === undefined
      ? initAuthCreds()
      : (saved as AuthenticationCreds);
  }

  saveCredentials(credentials: AuthenticationCreds): void {
    this.#write(...CREDENTIALS, credentials);
  }

  /** Whether the whole list of contacts was received in this session. */
  get hasContacts(): boolean {
    return this.#read(...CONTACTS_FETCHED) === true;
  }

  /** Makes Baileys ask for the whole list next time, and not only for what changed. */
  restartContacts(): void {
    this.#secrets.delete("app-state-sync-version", CONTACTS_PART);
  }

  /** Call it after asking. If nothing arrived, the next connection has to ask again. */
  noteContacts(): void {
    if (this.#read("app-state-sync-version", CONTACTS_PART) !== undefined)
      this.#write(...CONTACTS_FETCHED, true);
  }

  /** WhatsApp hides phone numbers behind other addresses. Baileys saves the ones it learns. */
  hiddenUserOf(phone: string): string | undefined {
    const user = this.#read("lid-mapping", phone);
    return typeof user === "string" ? user : undefined;
  }

  forgetSession(): void {
    this.#secrets.clear();
  }

  close(): void {
    this.#secrets.close();
  }

  #createKeyStore(): Required<SignalKeyStore> {
    return {
      get: <T extends KeyType>(type: T, ids: string[]) => {
        const found: Record<string, SignalDataTypeMap[T]> = {};
        for (const id of ids) {
          const value = this.#read(type, id);
          if (value !== undefined) found[id] = restore(type, value);
        }
        return found;
      },
      set: (data: SignalDataSet) => {
        this.#secrets.together(() => {
          for (const [type, values] of Object.entries(data)) {
            for (const [id, value] of Object.entries(values)) {
              if (value === null) this.#secrets.delete(type, id);
              else this.#write(type, id, value);
            }
          }
        });
      },
      clear: () => {
        this.#secrets.clearAllExcept(CREDENTIALS[0]);
      },
      list: <T extends KeyType>(type: T) => this.#list(type),
      listIds: (type: KeyType) => this.#listIds(type),
    };
  }

  // eslint-disable-next-line @typescript-eslint/require-await -- Baileys expects an async iterator
  async *#listIds(type: KeyType): AsyncGenerator<string> {
    yield* this.#secrets.ids(type);
  }

  async *#list<T extends KeyType>(
    type: T,
  ): AsyncGenerator<readonly [string, SignalDataTypeMap[T]]> {
    for await (const id of this.#listIds(type)) {
      const value = this.#read(type, id);
      if (value !== undefined) yield [id, restore(type, value)];
    }
  }

  #read(type: string, id: string): unknown {
    const json = this.#secrets.read(type, id);
    return json === undefined
      ? undefined
      : (JSON.parse(json, BufferJSON.reviver) as unknown);
  }

  #write(type: string, id: string, value: unknown): void {
    this.#secrets.write(type, id, JSON.stringify(value, BufferJSON.replacer));
  }
}

/** Answers without unlocking the session, so it never brings up a Keychain prompt. */
export function hasSavedSession(folder: string): boolean {
  return hasSecret(folder, FILE_NAME, CREDENTIALS[0]);
}

/** Values are saved as JSON, but Baileys needs this type back as a protocol object. */
function restore<T extends KeyType>(
  type: T,
  value: unknown,
): SignalDataTypeMap[T] {
  const restored =
    type === "app-state-sync-key"
      ? proto.Message.AppStateSyncKeyData.fromObject(value as object)
      : value;
  return restored as SignalDataTypeMap[T];
}
