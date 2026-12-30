import type { MenuItemConstructorOptions } from "electron";

export interface LoginState {
  openAtLogin: boolean;
  canOpenAtLogin: boolean;
}

export interface TrayActions {
  open(): void;
  setOpenAtLogin(openAtLogin: boolean): void;
  quit(): void;
}

export function trayMenu(
  { openAtLogin, canOpenAtLogin }: LoginState,
  actions: TrayActions,
): MenuItemConstructorOptions[] {
  return [
    {
      label: "Open Siftara",
      click: () => {
        actions.open();
      },
    },
    { type: "separator" },
    {
      label: "Start at login",
      type: "checkbox",
      checked: openAtLogin,
      enabled: canOpenAtLogin,
      click: () => {
        actions.setOpenAtLogin(!openAtLogin);
      },
    },
    { type: "separator" },
    {
      label: "Quit Siftara",
      click: () => {
        actions.quit();
      },
    },
  ];
}
