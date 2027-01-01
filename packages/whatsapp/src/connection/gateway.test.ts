import { EventEmitter } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { MessageRef, SourceEvents, SourceStatus } from "@siftara/core";
import {
  DisconnectReason,
  proto,
  WAMessageStubType,
  type AuthenticationCreds,
  type UserFacingSocketConfig,
  type WAMessageKey,
} from "baileys";
import { afterEach, beforeEach, expect, test } from "vitest";
import { WhatsAppGateway, type Socket } from "./gateway.ts";
import { fakeProtector, refusingProtector } from "@siftara/secrets/testing";

class FakeSocket {
  readonly ev = new EventEmitter();
  readonly config: UserFacingSocketConfig;
  readonly readKeys: WAMessageKey[] = [];
  status = "connecting";
  destroyed = false;
  groupRequests = 0;
  readonly contactRequests: string[][] = [];
  /** Whether WhatsApp answers a request for the contacts. */
  hasContacts = true;

  constructor(config: UserFacingSocketConfig) {
    this.config = config;
  }

  connect(): Promise<void> {
    return Promise.reject(new Error("closed before it opened"));
  }

  destroy(): Promise<void> {
    this.destroyed = true;
    return Promise.resolve();
  }

  groupFetchAllParticipating(): Promise<never> {
    this.groupRequests += 1;
    return Promise.reject(new Error("timed out"));
  }

  readMessages(keys: WAMessageKey[]): Promise<void> {
    this.readKeys.push(...keys);
    return Promise.resolve();
  }

  async resyncAppState(parts: string[]): Promise<void> {
    this.contactRequests.push(parts);
    const { keys } = this.config.auth;
    const saved = await keys.get("app-state-sync-version", parts);
    expect(saved).toEqual({});
    if (!this.hasContacts) return;
    const state = { version: 1, hash: Buffer.alloc(0), indexValueMap: {} };
    await keys.set({ "app-state-sync-version": { [parts[0] ?? ""]: state } });
  }

  open(): void {
    this.status = "open";
    this.ev.emit("connection.update", { connection: "open" });
  }

  link(id: string): void {
    const change: Partial<AuthenticationCreds> = { me: { id } };
    Object.assign(this.config.auth.creds, change);
    this.ev.emit("creds.update", change);
  }

  close(statusCode: number): void {
    this.status = "closed";
    const error = Object.assign(new Error(), { output: { statusCode } });
    this.ev.emit("connection.update", {
      connection: "close",
      lastDisconnect: { error, date: new Date() },
    });
  }
}

let folder: string;
let gateway: WhatsAppGateway;
let sockets: FakeSocket[];
let statuses: SourceStatus[];
let codes: string[];
let received: unknown[][];

const events: SourceEvents = {
  onStatus: (status: SourceStatus) => void statuses.push(status),
  onMessage: (...args) => void received.push(["message", ...args]),
  onEdited: (...args) => void received.push(["edited", ...args]),
  onDeleted: (...args) => void received.push(["deleted", ...args]),
  onChat: (...args) => void received.push(["chat", ...args]),
  onContacts: (...args) => void received.push(["contacts", ...args]),
  onSameContact: (...args) => void received.push(["same", ...args]),
  onRead: () => undefined,
};

function createGateway(protector = fakeProtector): WhatsAppGateway {
  const options = {
    folder,
    protector,
    onLinkCode: (code: string) => void codes.push(code),
  };
  return new WhatsAppGateway(options, (config) => {
    const socket = new FakeSocket(config);
    sockets.push(socket);
    return socket as unknown as Socket;
  });
}

function currentSocket(): FakeSocket {
  const socket = sockets.at(-1);
  if (!socket) throw new Error("No socket was created");
  return socket;
}

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  [sockets, statuses, codes, received] = [[], [], [], []];
  gateway = createGateway();
});
afterEach(async () => {
  await gateway.stop();
  rmSync(folder, { recursive: true });
});

test("offers nothing beyond starting, stopping and marking as read", () => {
  const methods = Object.getOwnPropertyNames(WhatsAppGateway.prototype);
  expect(methods.sort()).toEqual(["constructor", "start", "stop"]);
  expect(Object.keys(gateway).sort()).toEqual(["actions", "name"]);
  expect(Object.keys(gateway.actions)).toEqual(["markRead"]);
});

test("connects without appearing online or asking for the full history", async () => {
  await gateway.start(events);
  const { config } = currentSocket();
  expect(config.markOnlineOnConnect).toBe(false);
  expect(config.syncFullHistory).toBe(false);
  const { RECENT, FULL, ON_DEMAND } = proto.Message.HistorySyncType;
  const isWanted = (syncType: proto.Message.HistorySyncType) =>
    config.shouldSyncHistoryMessage?.({ syncType });
  expect([RECENT, FULL, ON_DEMAND].map(isWanted)).toEqual([true, false, false]);
});

test("shows each code to scan, then reports being connected", async () => {
  await gateway.start(events);
  currentSocket().ev.emit("connection.update", { connection: "connecting" });
  currentSocket().ev.emit("connection.update", { qr: "first" });
  currentSocket().ev.emit("connection.update", { qr: "second" });
  currentSocket().open();
  expect(codes).toEqual(["first", "second"]);
  expect(statuses).toEqual([
    "connecting",
    "needs-linking",
    "needs-linking",
    "connected",
  ]);
});

test("asks to link again when nobody scanned the code", async () => {
  await gateway.start(events);
  currentSocket().close(DisconnectReason.timedOut);
  expect(statuses).toEqual(["needs-linking"]);
});

test("stays linked after a restart", async () => {
  await gateway.start(events);
  currentSocket().link("me@example");
  await gateway.stop();
  await gateway.start(events);
  expect(currentSocket().config.auth.creds.me?.id).toBe("me@example");
});

test("a dropped connection keeps the session", async () => {
  await gateway.start(events);
  currentSocket().link("me@example");
  currentSocket().close(DisconnectReason.connectionLost);
  expect(statuses).toEqual(["disconnected"]);
  await gateway.start(events);
  expect(currentSocket().config.auth.creds.me?.id).toBe("me@example");
});

test("being logged out forgets the session and asks to link again", async () => {
  await gateway.start(events);
  const loggedOut = currentSocket();
  loggedOut.link("me@example");
  loggedOut.close(DisconnectReason.loggedOut);
  await expect.poll(() => statuses).toEqual(["needs-linking"]);
  expect(loggedOut.destroyed).toBe(true);
  expect(sockets).toHaveLength(1);
  await gateway.start(events);
  expect(currentSocket().config.auth.creds.me).toBeUndefined();
});

test("starting twice never leaves two connections", async () => {
  await Promise.all([gateway.start(events), gateway.start(events)]);
  expect(sockets.map((socket) => socket.destroyed)).toEqual([true, false]);
});

test("a locked session can be tried again", async () => {
  const locked = createGateway(refusingProtector);
  await expect(locked.start(events)).rejects.toThrow(/unlocked/);
  expect(sockets).toHaveLength(0);
  await gateway.start(events);
  expect(sockets).toHaveLength(1);
});

test("marks exactly the named messages as read", async () => {
  const inGroup: MessageRef = {
    source: "whatsapp",
    chatId: "family@g.us",
    senderId: "aunt@lid",
    messageId: "A1",
  };
  const inPrivate: MessageRef = {
    source: "whatsapp",
    chatId: "friend@lid",
    senderId: "friend@lid",
    messageId: "B1",
  };
  await gateway.start(events);
  currentSocket().open();
  await gateway.actions.markRead([inGroup, inPrivate]);
  expect(currentSocket().readKeys).toEqual([
    {
      remoteJid: "family@g.us",
      participant: "aunt@lid",
      id: "A1",
      fromMe: false,
    },
    { remoteJid: "friend@lid", id: "B1", fromMe: false },
  ]);
});

test("refuses to mark as read while disconnected", async () => {
  await expect(gateway.actions.markRead([])).rejects.toThrow(/not connected/);
  await gateway.start(events);
  await expect(gateway.actions.markRead([])).rejects.toThrow(/not connected/);
});

const groupKey = {
  remoteJid: "family@g.us",
  participant: "aunt@lid",
  id: "A1",
  fromMe: false,
};
const incoming = {
  key: groupKey,
  messageTimestamp: 1_767_000_000,
  message: { conversation: "Lunch on Sunday?" },
};

test("reports messages, edits, deletions and group names without reading anything", async () => {
  await gateway.start(events);
  const socket = currentSocket();
  socket.link("me@example");
  socket.open();
  socket.ev.emit("groups.update", [{ id: "family@g.us", subject: "Family" }]);
  for (const type of ["notify", "append"])
    socket.ev.emit("messages.upsert", { type, messages: [incoming] });
  const editedMessage = { message: { conversation: "Lunch on Monday?" } };
  socket.ev.emit("messages.update", [
    { key: groupKey, update: { message: { editedMessage } } },
    { key: groupKey, update: { status: 3 } },
    {
      key: { ...groupKey, participant: "admin@lid" },
      update: { message: null, messageStubType: WAMessageStubType.REVOKE },
    },
  ]);
  socket.ev.emit("messages.delete", { keys: [{ ...groupKey, id: "A2" }] });

  expect(received.map(([kind]) => kind)).toEqual([
    "chat",
    "message",
    "message",
    "edited",
    "deleted",
    "deleted",
  ]);
  expect(received[3]?.[2]).toEqual({ kind: "text", text: "Lunch on Monday?" });
  expect(received[4]?.[1]).toEqual({
    source: "whatsapp",
    chatId: "family@g.us",
    messageId: "A1",
  });
  expect(socket.groupRequests).toBe(1);
  expect(socket.readKeys).toEqual([]);
});

test("asks Baileys to skip statuses and channels altogether", async () => {
  await gateway.start(events);
  const ignores = currentSocket().config.shouldIgnoreJid;
  expect(ignores?.("status@broadcast")).toBe(true);
  expect(ignores?.("news@newsletter")).toBe(true);
  expect(ignores?.("family@g.us")).toBe(false);
});

test("asks for the contacts until they arrive once, also in an older session", async () => {
  for (const [hasContacts, requests] of [
    [false, 1],
    [true, 1],
    [true, 0],
  ] as const) {
    await gateway.start(events);
    const socket = currentSocket();
    socket.hasContacts = hasContacts;
    socket.open();
    await new Promise(setImmediate);
    expect(socket.contactRequests).toEqual(
      Array(requests).fill(["critical_unblock_low"]),
    );
  }
});

test("finds the contact behind a hidden address", async () => {
  await gateway.start(events);
  const { ev, config } = currentSocket();
  await config.auth.keys.set({ "lid-mapping": { "256000000002": "77" } });
  const id = "256000000002@s.whatsapp.net";
  ev.emit("contacts.upsert", [{ id, name: "Aunt Rose" }]);
  const key = { ...groupKey, participantAlt: id };
  ev.emit("messages.upsert", { messages: [{ ...incoming, key }] });
  expect(received.slice(0, 2)).toEqual([
    [
      "contacts",
      [{ source: "whatsapp", ids: [id, "77@lid"], name: "Aunt Rose" }],
    ],
    ["same", "whatsapp", "aunt@lid", id],
  ]);
});
