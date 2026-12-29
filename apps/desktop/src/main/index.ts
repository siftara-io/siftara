import path from "node:path";
import { Engine, startupMessage } from "@siftara/engine";
import { app, BrowserWindow, dialog, type Tray } from "electron";
import { channels } from "../shared/window-api.ts";
import { atMostEvery } from "./at-most-every.ts";
import { keychain } from "./keychain.ts";
import { answerRequests } from "./requests.ts";
import { createTray } from "./tray.ts";
import { pageUrl, showInboxWindow } from "./window.ts";

const LONGEST_GOODBYE_MS = 3_000;
/** Thousands of messages can arrive at once just after linking. */
const INBOX_UPDATE_MS = 300;

// Kept here because the icon disappears if the tray is garbage collected.
let tray: Tray | undefined;

const showInbox = () => void showInboxWindow();

if (app.requestSingleInstanceLock()) {
  app.on("second-instance", showInbox);
  app.on("activate", showInbox);
  // Having this listener stops Electron from quitting, so collecting can go on.
  app.on("window-all-closed", () => undefined);

  // Not awaited: Electron becomes ready only after this file has finished loading.
  void app.whenReady().then(start).catch(explainAndQuit);
} else {
  app.quit();
}

function start(): void {
  console.log(startupMessage());
  const engine = startEngine();
  closeBeforeQuitting(engine);
  answerRequests(engine, pageUrl);
  tray = createTray(showInbox);
  showInbox();
  void engine.resume();
}

/** Such as when the data was written by a newer version. Without this, nothing would appear at all. */
function explainAndQuit(error: unknown): void {
  const reason = error instanceof Error ? error.message : "Unknown error";
  dialog.showErrorBox("Siftara could not start", reason);
  app.exit(1);
}

function startEngine(): Engine {
  return new Engine({
    folder: path.join(app.getPath("userData"), "private"),
    protector: keychain,
    onConnection: (state) => {
      tellWindows(channels.connectionChanged, state);
    },
    onInboxChange: atMostEvery(INBOX_UPDATE_MS, () => {
      tellWindows(channels.inboxChanged);
    }),
  });
}

function tellWindows(channel: string, ...details: unknown[]): void {
  for (const window of BrowserWindow.getAllWindows())
    window.webContents.send(channel, ...details);
}

/** Leaves WhatsApp properly, but never lets that keep the app from quitting. */
function closeBeforeQuitting(engine: Engine): void {
  app.once("will-quit", (event) => {
    event.preventDefault();
    tray?.destroy();
    const tooLong = new Promise((resolve) => {
      setTimeout(resolve, LONGEST_GOODBYE_MS);
    });
    void Promise.race([engine.close(), tooLong]).finally(() => {
      app.exit();
    });
  });
}
