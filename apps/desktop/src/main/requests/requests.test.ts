import type { Engine } from "@siftara/engine";
import { expect, test, vi } from "vitest";
import { channels } from "../../shared/window-api.ts";
import { answerRequests, guard } from "./requests.ts";

const electron = vi.hoisted(() => ({
  ipcMain: { handle: vi.fn() },
  clipboard: { writeText: vi.fn(() => Promise.resolve()) },
  shell: { openExternal: vi.fn(() => Promise.resolve()) },
}));
vi.mock("electron", () => electron);

const page = "file:///Applications/Siftara.app/index.html";
const from = (url: string, parent: object | null = null) => ({
  senderFrame: { url, parent },
});

test("answers our own page", async () => {
  const answer = guard(page, () => "answer");
  await expect(answer(from(page))).resolves.toBe("answer");
});

test.each([
  ["another page", from("https://example.com/")],
  ["another file", from("file:///etc/passwd")],
  ["a page inside ours", from(page, {})],
  ["a page that is gone", { senderFrame: null }],
])("refuses %s", async (_case, event) => {
  const work = vi.fn();
  await expect(guard(page, work)(event)).rejects.toThrow("Request refused");
  expect(work).not.toHaveBeenCalled();
});

test("passes on the input that is expected", async () => {
  const answer = guard(page, (input) => input);
  await expect(answer(from(page), "input")).resolves.toBe("input");
  await expect(answer(from(page))).rejects.toThrow("Request refused");
});

test("refuses unexpected input", async () => {
  const work = vi.fn();
  const answer = guard(page, work);
  await expect(answer(from(page), "extra")).rejects.toThrow("Request refused");
  expect(work).not.toHaveBeenCalled();
});

test("errors do not pass on private details", async () => {
  const answer = guard(page, () => {
    throw new Error("Aunt Rose said lunch is at 2");
  });
  await expect(answer(from(page))).rejects.toThrow(/^The request failed$/);
});

test("answers every request, and lets only the engine choose what is opened or copied", async () => {
  const engine = {
    connection: "connection",
    inbox: "inbox",
    connect: vi.fn(),
    sort: vi.fn(),
    saveProfile: vi.fn(),
    setDone: vi.fn(),
    setPinned: vi.fn(),
    setFollowed: vi.fn(),
    blockSender: vi.fn(),
    unblock: vi.fn(),
    eraseDone: vi.fn(),
    saveMarkRead: vi.fn(),
    linkTo: (id: unknown) => `whatsapp://example/${String(id)}`,
    searchPhraseOf: () => "family meeting on",
  };
  answerRequests(engine as unknown as Engine, page);
  type Handler = (event: object, ...input: unknown[]) => Promise<unknown>;
  const handlers = new Map(
    electron.ipcMain.handle.mock.calls as [string, Handler][],
  );
  const { connectionChanged, inboxChanged, ...requests } = channels;
  expect([...handlers.keys()].sort()).toEqual(Object.values(requests).sort());
  expect(handlers.has(connectionChanged) || handlers.has(inboxChanged)).toBe(
    false,
  );

  const ask = (channel: string, ...input: unknown[]) =>
    handlers.get(channel)?.(from(page), ...input);
  expect(await ask(channels.getConnection)).toBe("connection");
  expect(await ask(channels.getInbox)).toBe("inbox");
  await ask(channels.connect);
  await ask(channels.sort);
  await ask(channels.saveProfile, "profile");
  await ask(channels.setDone, [1], true);
  await ask(channels.setPinned, 1, true);
  expect(engine.setPinned).toHaveBeenCalledWith(1, true);
  await ask(channels.setFollowed, "family@example", true);
  expect(engine.setFollowed).toHaveBeenCalledWith("family@example", true);
  await ask(channels.blockSender, 1);
  expect(engine.blockSender).toHaveBeenCalledWith(1);
  await ask(channels.unblock, 2);
  expect(engine.unblock).toHaveBeenCalledWith(2);
  await ask(channels.eraseDone);
  expect(engine.eraseDone).toHaveBeenCalledOnce();
  await ask(channels.saveMarkRead, "settings");
  expect(engine.saveMarkRead).toHaveBeenCalledWith("settings");
  expect(engine.connect).toHaveBeenCalledOnce();
  expect(engine.sort).toHaveBeenCalledOnce();
  expect(engine.saveProfile).toHaveBeenCalledWith("profile");
  expect(engine.setDone).toHaveBeenCalledWith([1], true);

  await ask(channels.openInWhatsApp, 1);
  expect(electron.shell.openExternal).toHaveBeenLastCalledWith(
    "whatsapp://example/1",
  );
  await ask(channels.findInWhatsApp, 1);
  expect(electron.clipboard.writeText).toHaveBeenCalledWith(
    "family meeting on",
  );
  expect(electron.shell.openExternal).toHaveBeenLastCalledWith("whatsapp://");
});
