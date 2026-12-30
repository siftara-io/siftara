import { expect, test, vi } from "vitest";
import { guard } from "./requests.ts";

const page = "file:///Applications/Siftara.app/index.html";
const from = (url: string, parent: object | null = null) => ({
  senderFrame: { url, parent },
});

test("answers our own page", async () => {
  const answer = guard(page, () => "answer");
  await expect(answer(from(page))).resolves.toBe("answer");
});

test.each([
  ["another page", from("https://example.com/")],
  ["another file", from("file:///etc/passwd")],
  ["a page inside ours", from(page, {})],
  ["a page that is gone", { senderFrame: null }],
])("refuses %s", async (_case, event) => {
  const work = vi.fn();
  await expect(guard(page, work)(event)).rejects.toThrow("Request refused");
  expect(work).not.toHaveBeenCalled();
});

test("passes on the input that is expected", async () => {
  const answer = guard(page, (input) => input);
  await expect(answer(from(page), "input")).resolves.toBe("input");
  await expect(answer(from(page))).rejects.toThrow("Request refused");
});

test("refuses unexpected input", async () => {
  const work = vi.fn();
  const answer = guard(page, work);
  await expect(answer(from(page), "extra")).rejects.toThrow("Request refused");
  expect(work).not.toHaveBeenCalled();
});

test("errors do not pass on private details", async () => {
  const answer = guard(page, () => {
    throw new Error("Aunt Rose said lunch is at 2");
  });
  await expect(answer(from(page))).rejects.toThrow(/^The request failed$/);
});
