import type { SourceStatus } from "@siftara/core";
import { SessionLockedError } from "@siftara/whatsapp";

export interface ConnectionState {
  /** "locked" means the Keychain did not unlock the saved session. */
  status: SourceStatus | "off" | "locked" | "failed";
  /** The QR code to scan, while there is one. */
  linkCode: string | null;
}

/** Remembers where the connection stands, so a window opened later can show it. */
export class Connection {
  readonly #onChange: (state: ConnectionState) => void;
  #state: ConnectionState = { status: "off", linkCode: null };

  constructor(onChange: (state: ConnectionState) => void) {
    this.#onChange = onChange;
  }

  get state(): ConnectionState {
    return this.#state;
  }

  async run(
    start: (onStatus: (status: SourceStatus) => void) => Promise<void>,
  ): Promise<void> {
    try {
      await start((status) => {
        this.setStatus(status);
      });
    } catch (error) {
      this.setStatus(error instanceof SessionLockedError ? "locked" : "failed");
    }
  }

  setStatus(status: ConnectionState["status"]): void {
    this.#set({ status, linkCode: null });
  }

  setLinkCode(linkCode: string): void {
    this.#set({ status: "needs-linking", linkCode });
  }

  #set(state: ConnectionState): void {
    this.#state = state;
    this.#onChange(state);
  }
}
