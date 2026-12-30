import { expect, test } from "vitest";
import {
  chooseInboxPage,
  isAllowedNavigation,
  secureWebPreferences,
} from "./window-security.ts";

test("the inbox page gets no direct access to Node.js or Electron", () => {
  expect(secureWebPreferences).toEqual({
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
  });
});

test("the window may reload its own page but not open another", () => {
  const page = "file:///Applications/Siftara.app/index.html";
  expect(isAllowedNavigation(page, page)).toBe(true);
  expect(isAllowedNavigation(page, "https://example.com/")).toBe(false);
  expect(isAllowedNavigation(page, "file:///etc/passwd")).toBe(false);
});

test("uses the development page only in a development copy", () => {
  const file = "/Applications/Siftara.app/index.html";
  const installed = "file:///Applications/Siftara.app/index.html";
  const server = "http://localhost:5173";
  expect(chooseInboxPage(file, server, false)).toBe("http://localhost:5173/");
  expect(chooseInboxPage(file, undefined, false)).toBe(installed);
  expect(chooseInboxPage(file, server, true)).toBe(installed);
});
