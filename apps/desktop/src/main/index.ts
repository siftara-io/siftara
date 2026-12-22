import { startupMessage } from "@siftara/engine";
import { app, BrowserWindow } from "electron";
import { openInboxWindow } from "./window.ts";

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) void openInboxWindow();
});

// Not awaited: Electron becomes ready only after this file has finished loading.
void app.whenReady().then(async () => {
  console.log(startupMessage());
  await openInboxWindow();
});
