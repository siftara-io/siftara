/**
 * # Keeps Baileys from writing logs
 *
 * Its logs can contain names and phone numbers, so we throw them away.
 */

import type { UserFacingSocketConfig } from "baileys";

type Logger = NonNullable<UserFacingSocketConfig["logger"]>;

const ignore = () => undefined;

export const silentLogger: Logger = {
  level: "silent",
  child: () => silentLogger,
  trace: ignore,
  debug: ignore,
  info: ignore,
  warn: ignore,
  error: ignore,
};
