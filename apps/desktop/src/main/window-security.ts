import { pathToFileURL } from "node:url";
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

/**
 * An installed copy ignores the development server. Otherwise another program could start Siftara
 * with its own page, which would then be answered like ours.
 */
export function chooseInboxPage(
  file: string,
  developmentServer: string | undefined,
  isInstalled: boolean,
): string {
  return developmentServer && !isInstalled
    ? new URL(developmentServer).href
    : pathToFileURL(file).href;
}
