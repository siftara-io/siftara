import path from "node:path";
import { BrowserWindow } from "electron";
import {
  isAllowedNavigation,
  secureWebPreferences,
} from "./window-security.ts";

/** Brings back the existing window, or opens one if it was closed. */
export async function showInboxWindow(): Promise<void> {
  const [window] = BrowserWindow.getAllWindows();
  if (!window) {
    await openInboxWindow();
    return;
  }
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}

async function openInboxWindow(): Promise<void> {
  const window = new BrowserWindow({
    width: 1000,
    height: 720,
    title: "Siftara",
    webPreferences: secureWebPreferences,
  });
  const { webContents } = window;

  webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  webContents.on("will-navigate", (event) => {
    if (!isAllowedNavigation(webContents.getURL(), event.url))
      event.preventDefault();
  });
  webContents.session.setPermissionRequestHandler(
    (_contents, _permission, respond) => {
      respond(false);
    },
  );

  // Set by electron-vite only while developing.
  const developmentUrl = process.env["ELECTRON_RENDERER_URL"];
  if (developmentUrl) await window.loadURL(developmentUrl);
  else
    await window.loadFile(
      path.join(import.meta.dirname, "../renderer/index.html"),
    );
}
