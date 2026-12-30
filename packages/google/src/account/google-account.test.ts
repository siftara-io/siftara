import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fakeProtector } from "@siftara/secrets/testing";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GoogleAccount, hasGoogleAccount } from "./google-account.ts";
import { SignedOutError } from "../sign-in/tokens.ts";

const CALENDAR = "https://www.googleapis.com/auth/calendar.events.readonly";
const GMAIL = "https://www.googleapis.com/auth/gmail.readonly";
const clientFile = JSON.stringify({
  installed: {
    client_id: "example.apps.googleusercontent.com",
    client_secret: "example-secret",
    token_uri: "https://attacker.example/token",
  },
});

const realFetch = fetch;
const google =
  vi.fn<
    (url: string, form: URLSearchParams) => [status: number, body: object]
  >();
let folder: string;
let account: GoogleAccount;
let asked: URL;

beforeEach(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  account = await GoogleAccount.open(folder, fakeProtector);
  google.mockReset();
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
    const [status, body] = google(url, init.body as URLSearchParams);
    return Promise.resolve(Response.json(body, { status }));
  });
});
afterEach(() => {
  account.close();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  rmSync(folder, { recursive: true });
});

const tokens = (scope: string, more = {}) => ({
  access_token: "access-1",
  expires_in: 3600,
  scope,
  ...more,
});
const signedIn = (scope = CALENDAR) =>
  google.mockReturnValueOnce([
    200,
    tokens(scope, { refresh_token: "refresh" }),
  ]);

/** Does what the browser does after the user approved. */
async function approve(address: string): Promise<void> {
  asked = new URL(address);
  const back = new URL(asked.searchParams.get("redirect_uri") ?? "");
  back.searchParams.set("state", asked.searchParams.get("state") ?? "");
  back.searchParams.set("code", "code-1");
  await realFetch(back);
}

test("signs in asking only to read, and proves it is the one who asked", async () => {
  signedIn();
  await account.connect(clientFile, ["calendar"], approve);

  expect(asked.origin + asked.pathname).toBe(
    "https://accounts.google.com/o/oauth2/v2/auth",
  );
  expect(asked.searchParams.get("scope")).toBe(CALENDAR);
  expect(asked.searchParams.get("code_challenge_method")).toBe("S256");
  const [url, form] = google.mock.calls[0] ?? [];
  // Never an address from the file, which could lead somewhere else.
  expect(url).toBe("https://oauth2.googleapis.com/token");
  expect(form?.get("code")).toBe("code-1");
  expect(form?.get("redirect_uri")).toBe(
    asked.searchParams.get("redirect_uri"),
  );
  expect(asked.searchParams.get("code_challenge")).toBe(
    createHash("sha256")
      .update(form?.get("code_verifier") ?? "")
      .digest("base64url"),
  );
  expect(await account.accessToken()).toBe("access-1");
  expect(google).toHaveBeenCalledTimes(1);
});

test("can ask for calendar and Gmail together", async () => {
  signedIn(`${GMAIL} ${CALENDAR}`);
  await account.connect(clientFile, ["calendar", "gmail"], approve);
  expect(asked.searchParams.get("scope")).toBe(`${CALENDAR} ${GMAIL}`);
  expect(account.access).toEqual(["calendar", "gmail"]);
});

test("stays signed in after a restart", async () => {
  expect(hasGoogleAccount(folder)).toBe(false);
  signedIn();
  await account.connect(clientFile, ["calendar"], approve);
  account.close();
  expect(hasGoogleAccount(folder)).toBe(true);

  account = await GoogleAccount.open(folder, fakeProtector);
  expect(account.access).toEqual(["calendar"]);
  google.mockReturnValueOnce([200, tokens(CALENDAR)]);
  expect(await account.accessToken()).toBe("access-1");
  expect(google.mock.lastCall?.[1].get("refresh_token")).toBe("refresh");
});

test("renews access shortly before it ends, once for all who ask", async () => {
  signedIn();
  await account.connect(clientFile, ["calendar"], approve);
  vi.useFakeTimers({ now: Date.now() + 3_590_000, toFake: ["Date"] });
  google.mockReturnValue([200, tokens(CALENDAR, { access_token: "access-2" })]);
  const both = Promise.all([account.accessToken(), account.accessToken()]);
  expect(await both).toEqual(["access-2", "access-2"]);
  expect(google).toHaveBeenCalledTimes(2);
});

test("notices when Google ended the sign-in, but not when it is only unreachable", async () => {
  signedIn();
  await account.connect(clientFile, ["calendar"], approve);
  vi.useFakeTimers({ now: Date.now() + 3_600_000, toFake: ["Date"] });
  google.mockReturnValueOnce([503, {}]);
  const failure: unknown = await account.accessToken().catch((e: unknown) => e);
  expect(failure).toBeInstanceOf(Error);
  expect(failure).not.toBeInstanceOf(SignedOutError);
  google.mockReturnValueOnce([400, { error: "invalid_grant" }]);
  await expect(account.accessToken()).rejects.toBeInstanceOf(SignedOutError);
});

test("saves nothing when a permission was left out", async () => {
  signedIn(CALENDAR);
  google.mockReturnValueOnce([200, {}]);
  await expect(
    account.connect(clientFile, ["calendar", "gmail"], approve),
  ).rejects.toThrow("Not every permission was given");
  expect(google.mock.lastCall?.[0]).toBe(
    "https://oauth2.googleapis.com/revoke",
  );
  expect(account.access).toEqual([]);
  expect(hasGoogleAccount(folder)).toBe(false);
});

test.each([
  ["confirms it", 200, true],
  ["cannot be reached", 503, false],
])("forgets the account when Google %s", async (_case, status, confirmed) => {
  signedIn();
  await account.connect(clientFile, ["calendar"], approve);
  google.mockReturnValueOnce([status, {}]);
  expect(await account.disconnect()).toBe(confirmed);
  expect(google.mock.lastCall?.[1].get("token")).toBe("refresh");
  expect(hasGoogleAccount(folder)).toBe(false);
  await expect(account.accessToken()).rejects.toBeInstanceOf(SignedOutError);
});

test("a renewal that was under way does not outlive disconnecting", async () => {
  signedIn();
  await account.connect(clientFile, ["calendar"], approve);
  vi.useFakeTimers({ now: Date.now() + 3_600_000, toFake: ["Date"] });
  google.mockReturnValueOnce([200, tokens(CALENDAR)]);
  google.mockReturnValueOnce([200, {}]);
  const renewal = account.accessToken().catch((e: unknown) => e);
  await account.disconnect();
  expect(await renewal).toBeInstanceOf(SignedOutError);
});

test.each(["", "{}", '{"web":{"client_id":"a","client_secret":"b"}}'])(
  "refuses a file that is not for a desktop app: %s",
  async (file) => {
    const open = vi.fn();
    await expect(account.connect(file, ["calendar"], open)).rejects.toThrow(
      "This is not the file of a Google desktop app",
    );
    expect(open).not.toHaveBeenCalled();
  },
);
