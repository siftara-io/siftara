/** Locks and unlocks our encryption key. The desktop app does this with the macOS Keychain. */
export interface KeyProtector {
  protect(key: string): Promise<Uint8Array>;
  unprotect(protectedKey: Uint8Array): Promise<string>;
}

/** The saved session is intact, but its key could not be unlocked, such as when a Keychain prompt is refused. */
export class SessionLockedError extends Error {
  override readonly name = "SessionLockedError";

  constructor(cause: unknown) {
    super("The saved WhatsApp session could not be unlocked", { cause });
  }
}
