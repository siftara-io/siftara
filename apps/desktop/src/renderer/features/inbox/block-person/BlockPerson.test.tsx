// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { BlockPerson } from "./BlockPerson.tsx";

const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

test("blocks nobody before it is confirmed", async () => {
  const onBlock = vi.fn(() => Promise.resolve());
  render(<BlockPerson name="Peter" onBlock={onBlock} />);
  await click("Block Peter");
  expect(screen.getByRole("alert").textContent).toContain("only in Siftara");
  await click("Cancel");
  await click("Block Peter");
  expect(onBlock).not.toHaveBeenCalled();
  await click("Block");
  expect(onBlock).toHaveBeenCalledOnce();
});

test("says when it failed, and can be tried again", async () => {
  const onBlock = vi.fn(() => Promise.reject(new Error("full disk")));
  render(<BlockPerson name="Peter" onBlock={onBlock} />);
  await click("Block Peter");
  await click("Block");
  expect(screen.getByRole("alert").textContent).toContain("Try again?");
  await click("Block");
  expect(onBlock).toHaveBeenCalledTimes(2);
});
