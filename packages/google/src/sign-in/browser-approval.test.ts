import { expect, test } from "vitest";
import { askInBrowser } from "./browser-approval.ts";

const addressFor = (redirectUri: string, state: string) =>
  `https://example.com/?${new URLSearchParams({ redirectUri, state }).toString()}`;

/** Follows the way back to Siftara with these values, and returns the status of each answer. */
async function comeBack(
  address: string,
  ...answers: Record<string, string>[]
): Promise<number[]> {
  const { searchParams } = new URL(address);
  const statuses = [];
  for (const answer of answers) {
    const back = new URL(searchParams.get("redirectUri") ?? "");
    const state = searchParams.get("state") ?? "";
    back.search = new URLSearchParams({ state, ...answer }).toString();
    statuses.push((await fetch(back)).status);
  }
  return statuses;
}

test("returns the code, listening only on this computer", async () => {
  const { code, redirectUri } = await askInBrowser(
    addressFor,
    async (address) => {
      await comeBack(address, { code: "code-1" });
    },
  );
  expect(code).toBe("code-1");
  expect(redirectUri).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  await expect(fetch(redirectUri)).rejects.toThrow();
});

test("ignores answers to a question it did not ask", async () => {
  let statuses: number[] = [];
  const { code } = await askInBrowser(addressFor, async (address) => {
    statuses = await comeBack(
      address,
      { state: "guess", code: "forged" },
      { state: "guess", error: "access_denied" },
      { code: "real" },
    );
  });
  expect(statuses).toEqual([404, 404, 200]);
  expect(code).toBe("real");
});

test("stops when the user refuses", async () => {
  await expect(
    askInBrowser(addressFor, async (address) => {
      await comeBack(address, { error: "access_denied" });
    }),
  ).rejects.toThrow("Access was not given");
});

test("stops listening when nobody answers or the browser does not open", async () => {
  let used = "";
  const remember = (address: string) => {
    used = new URL(address).searchParams.get("redirectUri") ?? "";
    return Promise.resolve();
  };
  await expect(askInBrowser(addressFor, remember, 20)).rejects.toThrow(
    "Nobody answered in time",
  );
  await expect(fetch(used)).rejects.toThrow();
  await expect(
    askInBrowser(addressFor, () => Promise.reject(new Error("no browser"))),
  ).rejects.toThrow("no browser");
});
