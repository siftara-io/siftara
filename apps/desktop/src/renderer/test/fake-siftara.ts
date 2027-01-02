import type { ConnectionState, Inbox, WindowApi } from "@shared/window-api.ts";
import { vi } from "vitest";
import { inbox } from "./fixtures.ts";

/** What the engine would answer. A test may change it, and then tell the window. */
interface Answers {
  connection: ConnectionState;
  inbox: Inbox;
}

/** Stands in for the engine. */
export function fakeSiftara() {
  const answers: Answers = {
    connection: { status: "connected", linkCode: null },
    inbox,
  };
  const listeners = {
    connection: new Set<(state: ConnectionState) => void>(),
    inbox: new Set<() => void>(),
  };
  const api = {
    getConnection: vi.fn(() => Promise.resolve(answers.connection)),
    getInbox: vi.fn(() => Promise.resolve(answers.inbox)),
    connect: vi.fn(() => Promise.resolve()),
    sort: vi.fn(() => Promise.resolve()),
    saveProfile: vi.fn(() => Promise.resolve()),
    openInWhatsApp: vi.fn(() => Promise.resolve()),
    findInWhatsApp: vi.fn(() => Promise.resolve()),
    setDone: vi.fn(() => Promise.resolve()),
    setPinned: vi.fn(() => Promise.resolve()),
    setFollowed: vi.fn(() => Promise.resolve()),
    blockSender: vi.fn(() => Promise.resolve()),
    unblock: vi.fn(() => Promise.resolve()),
    eraseDone: vi.fn(() => Promise.resolve()),
    saveMarkRead: vi.fn(() => Promise.resolve()),
    onConnection: (listener) => {
      listeners.connection.add(listener);
      return () => listeners.connection.delete(listener);
    },
    onInboxChange: (listener) => {
      listeners.inbox.add(listener);
      return () => listeners.inbox.delete(listener);
    },
  } satisfies WindowApi;
  window.siftara = api;
  return {
    answers,
    listeners,
    api,
    tellConnection(state: ConnectionState) {
      for (const listener of listeners.connection) listener(state);
    },
    tellInbox() {
      for (const listener of listeners.inbox) listener();
    },
  };
}
