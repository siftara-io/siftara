import { startupMessage } from "@siftara/engine";
import { app, type Tray } from "electron";
import { createTray } from "./tray.ts";
import { showInboxWindow } from "./window.ts";

// Kept here because the icon disappears if the tray is garbage collected.
let tray: Tray | undefined;

const showInbox = () => void showInboxWindow();

if (app.requestSingleInstanceLock()) {
  app.on("second-instance", showInbox);
  app.on("activate", showInbox);
  // Having this listener stops Electron from quitting, so collecting can go on.
  app.on("window-all-closed", () => undefined);

  // Not awaited: Electron becomes ready only after this file has finished loading.
  void app.whenReady().then(() => {
    console.log(startupMessage());
    tray = createTray(showInbox);
    showInbox();
  });
  app.on("will-quit", () => tray?.destroy());
} else {
  app.quit();
}
