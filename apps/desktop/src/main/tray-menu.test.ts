import { expect, test, vi } from "vitest";
import { trayMenu } from "./tray-menu.ts";

const actions = { open: vi.fn(), setOpenAtLogin: vi.fn(), quit: vi.fn() };
const build = (openAtLogin: boolean, canOpenAtLogin = true) =>
  trayMenu({ openAtLogin, canOpenAtLogin }, actions);

test("offers to open, start at login and quit", () => {
  expect(build(false).flatMap(({ label }) => label ?? [])).toEqual([
    "Open Siftara",
    "Start at login",
    "Quit Siftara",
  ]);
});

test("starting at login reflects the setting and can be switched", () => {
  const item = (on: boolean) =>
    build(on).find(({ label }) => label === "Start at login");
  expect(item(false)?.checked).toBe(false);
  expect(item(true)?.checked).toBe(true);
  (item(false)?.click as () => void)();
  expect(actions.setOpenAtLogin).toHaveBeenLastCalledWith(true);
  (item(true)?.click as () => void)();
  expect(actions.setOpenAtLogin).toHaveBeenLastCalledWith(false);
});

test("a development copy cannot be set to start at login", () => {
  const item = build(false, false).find(({ type }) => type === "checkbox");
  expect(item?.enabled).toBe(false);
});
