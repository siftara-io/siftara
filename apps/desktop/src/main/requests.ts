import { WHATSAPP_APP, type Engine } from "@siftara/engine";
import { clipboard, ipcMain, shell } from "electron";
import { channels } from "../shared/window-api.ts";

interface Sender {
  senderFrame: { url: string; parent: object | null } | null;
}

export function answerRequests(engine: Engine, pageUrl: string): void {
  ipcMain.handle(
    channels.getConnection,
    guard(pageUrl, () => engine.connection),
  );
  ipcMain.handle(
    channels.connect,
    guard(pageUrl, () => engine.connect()),
  );
  ipcMain.handle(
    channels.getInbox,
    guard(pageUrl, () => engine.inbox),
  );
  ipcMain.handle(
    channels.sort,
    guard(pageUrl, () => {
      engine.sort();
    }),
  );
  ipcMain.handle(
    channels.saveProfile,
    guard(pageUrl, (profile) => {
      engine.saveProfile(profile);
    }),
  );
  ipcMain.handle(
    channels.setDone,
    guard(pageUrl, (messageIds, isDone) => {
      engine.setDone(messageIds, isDone);
    }),
  );
  ipcMain.handle(
    channels.openInWhatsApp,
    guard(pageUrl, (messageId) => shell.openExternal(engine.linkTo(messageId))),
  );
  ipcMain.handle(
    channels.findInWhatsApp,
    guard(pageUrl, async (messageId) => {
      await clipboard.writeText(engine.searchPhraseOf(messageId));
      await shell.openExternal(WHATSAPP_APP);
    }),
  );
}

/** Answers only our own page and only the input that `work` names, and hides the details of errors because they could quote messages. */
export function guard<Result>(
  pageUrl: string,
  work: (...input: unknown[]) => Result | Promise<Result>,
) {
  return async (event: Sender, ...input: unknown[]): Promise<Result> => {
    const frame = event.senderFrame;
    if (frame?.url !== pageUrl || frame.parent || input.length !== work.length)
      throw new Error("Request refused");
    try {
      return await work(...input);
    } catch {
      throw new Error("The request failed");
    }
  };
}
