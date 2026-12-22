import type { WebPreferences } from "electron";

export const secureWebPreferences = {
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  webSecurity: true,
} satisfies WebPreferences;

export function isAllowedNavigation(
  currentUrl: string,
  targetUrl: string,
): boolean {
  return targetUrl === currentUrl;
}
