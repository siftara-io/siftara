/**
 * # The connection to WhatsApp
 *
 * Shows the QR code, connects, says whether we are connected, and marks messages as read.
 * Only this file talks to WhatsApp, and it has no way to send a message.
 *
 * `events` is a set of functions to call when something happens, like `onClick` or `onChange`.
 */

import type { MessageRef, MessageSource, SourceEvents } from "@siftara/core";
import type { KeyProtector } from "@siftara/secrets";
import {
  DisconnectReason,
  isJidGroup,
  type AuthenticationCreds,
  type ConnectionState,
  type UserFacingSocketConfig,
  type WAMessageKey,
  type WASocket,
} from "baileys";
import { isIgnoredChat } from "../messages/convert.ts";
import { isWantedHistory } from "../messages/history.ts";
import { reportReceived } from "../messages/receive.ts";
import { reconnectDelay } from "./reconnect-policy.ts";
import { CONTACTS_PART, SessionStore } from "../session/session-store.ts";
import { silentLogger } from "./silent-logger.ts";
import { SOURCE_NAME } from "../source-name.ts";

export interface WhatsAppOptions {
  /** Where the encrypted session is kept. */
  folder: string;
  protector: KeyProtector;
  /** Called with each new QR code to scan while the account is not linked. */
  onLinkCode(code: string): void;
}

/** The only parts of the connection the gateway uses. */
export type Socket = Pick<
  WASocket,
  | "connect"
  | "destroy"
  | "ev"
  | "groupFetchAllParticipating"
  | "readMessages"
  | "resyncAppState"
  | "status"
>;
export type SocketFactory = (config: UserFacingSocketConfig) => Socket;

const socketSettings = {
  autoConnect: false,
  reconnect: reconnectDelay,
  // Baileys announces the account as online unless told not to.
  markOnlineOnConnect: false,
  syncFullHistory: false,
  shouldSyncHistoryMessage: isWantedHistory,
  shouldIgnoreJid: isIgnoredChat,
  // Its log entries can contain names and phone numbers.
  logger: silentLogger,
} satisfies Partial<UserFacingSocketConfig>;

/** The only code that can reach WhatsApp. It must never offer a way to send or delete messages. */
export class WhatsAppGateway implements MessageSource {
  readonly name = SOURCE_NAME;
  readonly actions = {
    markRead: (refs: readonly MessageRef[]) => this.#markRead(refs),
  };

  readonly #options: WhatsAppOptions;
  readonly #createSocket: SocketFactory;
  #store: SessionStore | undefined;
  #socket: Socket | undefined;
  #lastTask: Promise<void> = Promise.resolve();

  constructor(options: WhatsAppOptions, createSocket: SocketFactory) {
    this.#options = options;
    this.#createSocket = createSocket;
  }

  /** Connects, or shows a code to scan if not linked. Call it again to retry or to link again. */
  start(events: SourceEvents): Promise<void> {
    return this.#inOrder(async () => {
      await this.#disconnect();
      const { folder, protector } = this.#options;
      this.#store ??= await SessionStore.open(folder, protector);
      this.#connect(this.#store, events);
    });
  }

  stop(): Promise<void> {
    return this.#inOrder(async () => {
      await this.#disconnect();
      this.#store?.close();
      this.#store = undefined;
    });
  }

  /** Two connections with one session would log each other out, so changes never overlap. */
  #inOrder(task: () => Promise<void>): Promise<void> {
    const result = this.#lastTask.then(task);
    this.#lastTask = result.catch(() => undefined);
    return result;
  }

  #connect(store: SessionStore, events: SourceEvents): void {
    const credentials = store.loadCredentials();
    const socket = this.#createSocket({
      ...socketSettings,
      auth: { creds: credentials, keys: store.keys },
    });
    this.#socket = socket;

    // Baileys applies each update to `credentials` itself, before this runs.
    socket.ev.on("creds.update", () => {
      store.saveCredentials(credentials);
    });
    socket.ev.on("connection.update", (update) => {
      if (isSessionOver(update)) void this.#forgetSession(socket, events);
      else this.#report(update, credentials, events);
      if (update.connection === "open") {
        requestGroupNames(socket);
        void this.#requestContacts(socket, store);
      }
    });
    const findHiddenUser = (phone: string) => store.hiddenUserOf(phone);
    reportReceived(socket.ev, credentials, findHiddenUser, events);
    // Failures arrive as connection updates too, so this one needs no handling.
    socket.connect().catch(() => undefined);
  }

  #report(
    { connection, qr }: Partial<ConnectionState>,
    credentials: AuthenticationCreds,
    events: SourceEvents,
  ): void {
    if (qr) {
      events.onStatus("needs-linking");
      this.#options.onLinkCode(qr);
    } else if (connection === "connecting") events.onStatus("connecting");
    else if (connection === "open") events.onStatus("connected");
    else if (connection === "close")
      events.onStatus(credentials.me ? "disconnected" : "needs-linking");
  }

  /** WhatsApp sends the whole list only once, which sessions from before Siftara used it have missed. */
  async #requestContacts(socket: Socket, store: SessionStore): Promise<void> {
    try {
      if (store.hasContacts) return;
      store.restartContacts();
      await socket.resyncAppState([CONTACTS_PART], true);
      if (this.#socket === socket) store.noteContacts();
    } catch {
      // Names are not worth a broken connection. The next one asks again.
    }
  }

  /** WhatsApp has ended this session for good, so its keys are useless. */
  #forgetSession(socket: Socket, events: SourceEvents): Promise<void> {
    return this.#inOrder(async () => {
      if (this.#socket !== socket) return;
      await this.#disconnect();
      this.#store?.forgetSession();
      events.onStatus("needs-linking");
    });
  }

  async #disconnect(): Promise<void> {
    const socket = this.#socket;
    this.#socket = undefined;
    await socket?.destroy();
  }

  async #markRead(refs: readonly MessageRef[]): Promise<void> {
    if (this.#socket?.status !== "open")
      throw new Error("WhatsApp is not connected");
    await this.#socket.readMessages(refs.map(toMessageKey));
  }
}

/** Baileys reports the names as group updates. Without them groups stay unnamed until next time. */
function requestGroupNames(socket: Socket): void {
  socket.groupFetchAllParticipating().catch(() => undefined);
}

function isSessionOver({
  connection,
  lastDisconnect,
}: Partial<ConnectionState>): boolean {
  if (connection !== "close") return false;
  const error = lastDisconnect?.error;
  const code = error && "output" in error ? error.output.statusCode : undefined;
  return (
    code === DisconnectReason.loggedOut ||
    code === DisconnectReason.multideviceMismatch
  );
}

function toMessageKey(ref: MessageRef): WAMessageKey {
  return {
    remoteJid: ref.chatId,
    id: ref.messageId,
    fromMe: false,
    ...(isJidGroup(ref.chatId) && { participant: ref.senderId }),
  };
}
