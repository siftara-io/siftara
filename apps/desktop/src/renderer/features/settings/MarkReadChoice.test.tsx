// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { MarkReadChoice } from "./MarkReadChoice.tsx";

const both = { personal: true, groups: true };
const box = (name: string) =>
  screen.getByRole<HTMLInputElement>("checkbox", { name });

test("saves each choice as soon as it is made", async () => {
  const onSave = vi.fn(() => Promise.resolve());
  render(<MarkReadChoice settings={both} onSave={onSave} />);
  await userEvent.click(box("Personal messages"));
  expect(box("Personal messages").checked).toBe(false);
  await userEvent.click(box("Group messages"));
  expect(onSave.mock.calls).toEqual([
    [{ personal: false, groups: true }],
    [{ personal: false, groups: false }],
  ]);
});

test("shows what is really saved when saving fails", async () => {
  const onSave = () => Promise.reject(new Error("full disk"));
  render(<MarkReadChoice settings={both} onSave={onSave} />);
  await userEvent.click(box("Personal messages"));
  expect(box("Personal messages").checked).toBe(true);
  expect(screen.getByRole("status").textContent).toContain("not be saved");
});
