import { WHATSAPP_APP, type Engine } from "@siftara/engine";
import { clipboard, ipcMain, shell } from "electron";
import { channels } from "../../shared/window-api.ts";

interface Sender {
  senderFrame: { url: string; parent: object | null } | null;
}

type Work<Result> = (...input: unknown[]) => Result | Promise<Result>;

export function answerRequests(engine: Engine, pageUrl: string): void {
  const answer = (channel: string, work: Work<unknown>) => {
    ipcMain.handle(channel, guard(pageUrl, work));
  };
  answer(channels.getConnection, () => engine.connection);
  answer(channels.connect, () => engine.connect());
  answer(channels.getInbox, () => engine.inbox);
  answer(channels.sort, () => {
    engine.sort();
  });
  answer(channels.saveProfile, (profile) => {
    engine.saveProfile(profile);
  });
  answer(channels.setDone, (messageIds, isDone) => {
    engine.setDone(messageIds, isDone);
  });
  answer(channels.setPinned, (messageId, isPinned) => {
    engine.setPinned(messageId, isPinned);
  });
  answer(channels.setFollowed, (chatId, isFollowed) => {
    engine.setFollowed(chatId, isFollowed);
  });
  answer(channels.blockSender, (messageId) => {
    engine.blockSender(messageId);
  });
  answer(channels.unblock, (personId) => {
    engine.unblock(personId);
  });
  answer(channels.eraseDone, () => {
    engine.eraseDone();
  });
  answer(channels.saveMarkRead, (settings) => {
    engine.saveMarkRead(settings);
  });
  answer(channels.openInWhatsApp, (messageId) =>
    shell.openExternal(engine.linkTo(messageId)),
  );
  answer(channels.findInWhatsApp, async (messageId) => {
    await clipboard.writeText(engine.searchPhraseOf(messageId));
    await shell.openExternal(WHATSAPP_APP);
  });
}

/** Answers only our own page and only the input that `work` names, and hides the details of errors because they could quote messages. */
export function guard<Result>(pageUrl: string, work: Work<Result>) {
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
