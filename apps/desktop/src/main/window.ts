import path from "node:path";
import { app, BrowserWindow, nativeTheme } from "electron";
import {
  chooseInboxPage,
  isAllowedNavigation,
  secureWebPreferences,
} from "./window-security.ts";

/** The only page the app shows. The variable is set by electron-vite, only while developing. */
export const pageUrl = chooseInboxPage(
  path.join(import.meta.dirname, "../renderer/index.html"),
  process.env["ELECTRON_RENDERER_URL"],
  app.isPackaged,
);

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
    minWidth: 420,
    minHeight: 480,
    title: "Siftara",
    // The page draws up to the top edge, so its theme covers the whole window.
    titleBarStyle: "hiddenInset",
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0c1d22" : "#eef4f6",
    webPreferences: {
      ...secureWebPreferences,
      preload: path.join(import.meta.dirname, "../preload/index.cjs"),
    },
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

  await window.loadURL(pageUrl);
}
