import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { openDatabase } from "../database/database.ts";
import { MessageStore } from "../message-store/message-store.ts";
import { GroupStore } from "./group-store.ts";

test("lists only groups, by name, and remembers which are followed", () => {
  const folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  const db = openDatabase(folder);
  onTestFinished(() => {
    db.close();
    rmSync(folder, { recursive: true });
  });
  const messages = new MessageStore(db);
  const groups = new GroupStore(db);
  const saveChat = (name: string, type: "group" | "private") => {
    messages.saveChat({ source: "whatsapp", chatId: name, name, type });
  };
  saveChat("Tech Jobs", "group");
  saveChat("family", "group");
  saveChat("Grace", "private");

  groups.setFollowed("Tech Jobs", true);
  groups.setFollowed("Grace", true);
  // A new message saves the chat again, which must not undo the choice.
  saveChat("Tech Jobs", "group");
  expect(groups.all()).toEqual([
    { chatId: "family", name: "family", isFollowed: false },
    { chatId: "Tech Jobs", name: "Tech Jobs", isFollowed: true },
  ]);

  groups.setFollowed("Tech Jobs", false);
  expect(groups.all().some(({ isFollowed }) => isFollowed)).toBe(false);
});
