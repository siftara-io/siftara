import { app, Menu, Tray } from "electron";
import { trayIcon } from "./tray-icon.ts";
import { trayMenu, type TrayActions } from "./tray-menu.ts";

export function createTray(open: () => void): Tray {
  const actions: TrayActions = {
    open,
    setOpenAtLogin: (openAtLogin) => {
      app.setLoginItemSettings({ openAtLogin });
    },
    quit: () => {
      app.quit();
    },
  };
  const tray = new Tray(trayIcon());
  tray.setToolTip(app.getName());
  // Built on each click, because the login setting can also be changed in System Settings.
  tray.on("click", () => {
    const { openAtLogin } = app.getLoginItemSettings();
    const state = { openAtLogin, canOpenAtLogin: app.isPackaged };
    tray.popUpContextMenu(Menu.buildFromTemplate(trayMenu(state, actions)));
  });
  return tray;
}
