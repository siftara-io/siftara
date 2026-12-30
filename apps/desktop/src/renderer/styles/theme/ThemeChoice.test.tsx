// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { savedTheme } from "./theme.ts";
import { ThemeChoice } from "./ThemeChoice.tsx";

beforeEach(() => {
  localStorage.clear();
});

test("shows a theme at once and remembers it", async () => {
  render(<ThemeChoice />);
  await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
  expect(document.documentElement.dataset["theme"]).toBe("dark");
  expect(savedTheme()).toBe("dark");
});

test("follows the Mac when nothing valid was saved", () => {
  localStorage.setItem("theme", "purple");
  expect(savedTheme()).toBe("auto");
});
