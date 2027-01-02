// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { GroupPicker } from "./GroupPicker.tsx";

const family = { chatId: "family", name: "Family Group", isFollowed: false };
const jobs = { chatId: "jobs", name: "Tech Jobs", isFollowed: true };
const box = (name: string) => screen.getByRole("checkbox", { name });

test("finds a group by name, and follows or unfollows it", async () => {
  const onFollow = vi.fn(() => Promise.resolve());
  render(<GroupPicker groups={[family, jobs]} onFollow={onFollow} />);
  expect(screen.getByText("(1 followed)")).toBeTruthy();
  await userEvent.click(screen.getByText("Choose groups"));
  await userEvent.click(box("Tech Jobs"));
  await userEvent.type(screen.getByRole("searchbox"), " fam");
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  await userEvent.click(box("Family Group"));
  expect(onFollow.mock.calls).toEqual([
    ["jobs", false],
    ["family", true],
  ]);
  await userEvent.type(screen.getByRole("searchbox"), "xyz");
  expect(screen.getByText(/No group found/)).toBeTruthy();
});

test("is open when nothing is followed, and stays open after the first choice", () => {
  const follow = () => Promise.resolve();
  const { container, rerender } = render(
    <GroupPicker groups={[family]} onFollow={follow} />,
  );
  const details = container.querySelector("details");
  expect(details?.open).toBe(true);
  rerender(
    <GroupPicker
      groups={[{ ...family, isFollowed: true }]}
      onFollow={follow}
    />,
  );
  expect(details?.open).toBe(true);
});

test("says so when a choice cannot be saved", async () => {
  const onFollow = () => Promise.reject(new Error("full disk"));
  render(<GroupPicker groups={[family]} onFollow={onFollow} />);
  await userEvent.click(box("Family Group"));
  expect((await screen.findByRole("status")).textContent).toContain(
    "not be saved",
  );
});
