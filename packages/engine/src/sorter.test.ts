import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Message } from "@siftara/core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ModelUnavailableError } from "./classify/local-model.ts";
import { inputWith, messageWith } from "./classify/testing.ts";
import { readInbox } from "./inbox.ts";
import { Sorter } from "./sorter.ts";
import { openDatabase } from "./storage/database.ts";
import { MessageStore } from "./storage/message-store.ts";
import { ProfileStore } from "./storage/profile-store.ts";
import { RunStore } from "./storage/run-store.ts";

const user = { name: "Daniel", preferences: "Family plans" };
const { chat } = inputWith(messageWith(""));

let folder: string;
let db: DatabaseSync;
let messages: MessageStore;
let runs: RunStore;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  db = openDatabase(folder);
  messages = new MessageStore(db);
  runs = new RunStore(db);
});
afterEach(() => {
  db.close();
  rmSync(folder, { recursive: true });
});

function save(text: string, sentAt: number, change: Partial<Message> = {}) {
  const message = messageWith(text, { sentAt, ...change });
  message.ref.messageId = text;
  messages.save(message, chat);
  return message.ref;
}

const answer = (label: string) =>
  JSON.stringify({
    reason: "Because",
    category: "family",
    label,
    confidence: 0.9,
  });
const sorterWith = (ask: () => Promise<string>, onProgress = () => undefined) =>
  new Sorter(runs, { name: "small", ask }, onProgress);
const inbox = () => readInbox(runs, new ProfileStore(db), false);

test("sorts what is new, newest first, and shows it with its reason", async () => {
  save("Older", 1);
  save("Newer", 2);
  save("My own", 3, { fromMe: true });
  expect(inbox().unsorted).toBe(2);
  const answers = ["relevant", "low-priority"];
  const onProgress = vi.fn();
  await sorterWith(
    () => Promise.resolve(answer(answers.shift() ?? "")),
    onProgress,
  ).run(user);

  const { unsorted, lastRun, sections } = inbox();
  expect(unsorted).toBe(0);
  expect(lastRun?.error).toBeNull();
  expect(sections.relevant).toMatchObject({
    total: 1,
    messages: [
      {
        chat: "Family Group",
        sender: "Aunt Rose",
        text: "Newer",
        why: { category: "family", reason: "Because" },
      },
    ],
  });
  expect(sections["low-priority"].messages[0]?.text).toBe("Older");
  expect(onProgress).toHaveBeenCalledTimes(3);
});

test("gives the model the messages just before, including my own", async () => {
  save("First", 1, { fromMe: true });
  save("Second", 2);
  save("Later", 3);
  const prompts: string[] = [];
  const ask = (prompt: readonly { content: string }[]) => {
    prompts.push(prompt[1]?.content ?? "");
    return Promise.resolve(answer("uncertain"));
  };
  await new Sorter(runs, { name: "small", ask }, () => undefined).run(user);
  const second = JSON.parse(prompts[1] ?? "") as { before: unknown };
  expect(second.before).toEqual([{ from: "Daniel", text: "First" }]);
});

test("a stopped model is reported, and the next run continues", async () => {
  save("Older", 1);
  save("Newer", 2);
  const ask = vi
    .fn<() => Promise<string>>()
    .mockResolvedValueOnce(answer("relevant"))
    .mockRejectedValueOnce(new ModelUnavailableError("off"))
    .mockResolvedValue(answer("relevant"));
  const sorter = sorterWith(ask);
  await sorter.run(user);
  expect(inbox()).toMatchObject({
    unsorted: 1,
    lastRun: { error: "model-unavailable" },
  });
  await sorter.run(user);
  expect(inbox()).toMatchObject({ unsorted: 0, lastRun: { error: null } });
  expect(ask).toHaveBeenCalledTimes(3);
});

test("runs never overlap", async () => {
  save("Only", 1);
  const ask = vi.fn(() => Promise.resolve(answer("relevant")));
  const sorter = sorterWith(ask);
  await Promise.all([sorter.run(user), sorter.run(user)]);
  expect(ask).toHaveBeenCalledTimes(1);
  expect(sorter.isSorting).toBe(false);
});

test("a message edited while being sorted is sorted again", async () => {
  const ref = save("Lunch", 1);
  let asked = 0;
  await sorterWith(() => {
    asked += 1;
    if (asked === 1) messages.edit(ref, { kind: "text", text: "Dinner" });
    return Promise.resolve(answer("relevant"));
  }).run(user);
  expect(asked).toBe(2);
  expect(inbox().sections.relevant.messages.map(({ text }) => text)).toEqual([
    "Dinner",
  ]);
});

test("writes nothing after it is stopped", async () => {
  save("Only", 1);
  const onProgress = vi.fn();
  const sorter: Sorter = sorterWith(() => {
    sorter.stop();
    return Promise.resolve(answer("relevant"));
  }, onProgress);
  await sorter.run(user);
  expect(inbox()).toMatchObject({ unsorted: 1, lastRun: null });
  expect(onProgress).not.toHaveBeenCalled();
});

test("knows the phone number of a chat, and keeps it", () => {
  const known = { ...chat, type: "private" as const, phone: "256000000002" };
  messages.save(messageWith("Hello"), known);
  messages.saveChat({ ...chat, type: "private" });
  const [shown] = inbox().personal.messages;
  expect(shown?.opensChat).toBe(true);
  expect(runs.saved(shown?.id ?? 0)?.chat).toEqual(known);
  expect(shown?.canBeFound).toBe(true);
});

test("shows personal messages at once, and leaves only groups to the model", async () => {
  const personal = { ...chat, chatId: "personal", type: "private" as const };
  const savePersonal = (text: string, sentAt: number, fromMe = false) => {
    const message = messageWith(text, { sentAt, fromMe });
    message.ref = { ...message.ref, chatId: "personal", messageId: text };
    messages.save(message, { ...personal, name: fromMe ? null : "Grace" });
  };
  savePersonal("Older", 1);
  savePersonal("Newer", 2);
  savePersonal("My own", 3, true);
  save("In the group", 4);
  expect(inbox().unsorted).toBe(1);
  expect(inbox().personal).toMatchObject({
    total: 2,
    messages: [
      { chat: "Grace", sender: null, text: "Newer", why: null },
      { chat: "Grace", sender: null, text: "Older", why: null },
    ],
  });

  const ask = vi.fn(() => Promise.resolve(answer("relevant")));
  await sorterWith(ask).run(user);
  expect(ask).toHaveBeenCalledTimes(1);
  expect(inbox().sections.relevant.total).toBe(1);
  expect(inbox().personal.total).toBe(2);
});

test("a personal message sorted by an earlier version is shown only once", () => {
  messages.save(messageWith("Hello"), { ...chat, type: "private" });
  const runId = runs.start("small", "1");
  db.prepare(
    `INSERT INTO classifications
       (message_id, run_id, label, category, reason, confidence, decided_by)
     SELECT id, ?, 'relevant', 'family', 'Because', 1, 'model' FROM messages`,
  ).run(runId);
  expect(inbox().personal.total).toBe(1);
  expect(inbox().sections.relevant).toEqual({ total: 0, messages: [] });
});

test("remembers what the user said, and replaces it", () => {
  const profiles = new ProfileStore(db);
  expect(profiles.get()).toBeNull();
  profiles.save(user);
  profiles.save({ ...user, preferences: "Jobs" });
  expect(profiles.get()).toEqual({ name: "Daniel", preferences: "Jobs" });
});
