/** Locks and unlocks our encryption keys. The desktop app does this with the macOS Keychain. */
export interface KeyProtector {
  protect(key: string): Promise<Uint8Array>;
  unprotect(protectedKey: Uint8Array): Promise<string>;
}

/** The secrets are intact, but their key could not be unlocked, such as when a Keychain prompt is refused. */
export class SecretsLockedError extends Error {
  override readonly name = "SecretsLockedError";

  constructor(cause: unknown) {
    super("The saved secrets could not be unlocked", { cause });
  }
}
