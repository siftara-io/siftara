// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { EmptyDone } from "./EmptyDone.tsx";

const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

test("erases nothing before it is confirmed", async () => {
  const onEmpty = vi.fn(() => Promise.resolve());
  render(<EmptyDone total={12} onEmpty={onEmpty} />);
  await click("Empty this list");
  expect(screen.getByRole("alert").textContent).toContain("12 messages");
  await click("Cancel");
  await click("Empty this list");
  expect(onEmpty).not.toHaveBeenCalled();
  await click("Erase");
  expect(onEmpty).toHaveBeenCalledOnce();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("says when it failed, and can be tried again", async () => {
  const onEmpty = vi.fn(() => Promise.reject(new Error("full disk")));
  render(<EmptyDone total={1} onEmpty={onEmpty} />);
  await click("Empty this list");
  await click("Erase");
  expect(screen.getByRole("alert").textContent).toContain("Try again?");
  await click("Erase");
  expect(onEmpty).toHaveBeenCalledTimes(2);
});
