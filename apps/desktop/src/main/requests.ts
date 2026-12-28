import type { Engine } from "@siftara/engine";
import { ipcMain } from "electron";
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
}

/** Answers only our own page, and hides the details of errors because they could quote messages. */
export function guard<Result>(
  pageUrl: string,
  work: () => Result | Promise<Result>,
) {
  return async (event: Sender, ...input: unknown[]): Promise<Result> => {
    const frame = event.senderFrame;
    if (frame?.url !== pageUrl || frame.parent || input.length > 0)
      throw new Error("Request refused");
    try {
      return await work();
    } catch {
      throw new Error("The request failed");
    }
  };
}
