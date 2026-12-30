import { DisconnectReason, type ReconnectContext } from "baileys";
import { expect, test } from "vitest";
import { reconnectDelay } from "./reconnect-policy.ts";

const dropped: ReconnectContext = {
  error: undefined,
  statusCode: DisconnectReason.connectionLost,
  initiatedBy: "transport",
  attempt: 1,
  isLoggedIn: true,
};
const delay = (change: Partial<ReconnectContext>) =>
  reconnectDelay({ ...dropped, ...change });

test("waits longer after each failed attempt, up to about five minutes", () => {
  const delays = [1, 2, 3, 4, 5, 6, 7, 8].map((attempt) =>
    Number(delay({ attempt })),
  );
  expect(delays).toEqual([...delays].sort((a, b) => a - b));
  expect(delays[0]).toBeGreaterThanOrEqual(1_000);
  const last = Number(delay({ attempt: 1_000 }));
  expect(last).toBeGreaterThanOrEqual(300_000);
  expect(last).toBeLessThan(302_000);
});

test("restarts at once after linking, but not in a tight loop", () => {
  const statusCode = DisconnectReason.restartRequired;
  expect(delay({ statusCode })).toBe(0);
  expect(delay({ statusCode, attempt: 2 })).toBeGreaterThanOrEqual(1_000);
});

test.each([
  ["logged out", { statusCode: DisconnectReason.loggedOut }],
  ["blocked", { statusCode: DisconnectReason.forbidden }],
  ["replaced", { statusCode: DisconnectReason.connectionReplaced }],
  ["stopped by us", { initiatedBy: "local" }],
  ["never linked", { isLoggedIn: false }],
] as const)("does not reconnect when %s", (_case, change) => {
  expect(delay(change)).toBe(false);
});
