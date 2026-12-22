import { expect, test } from "vitest";
import {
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
