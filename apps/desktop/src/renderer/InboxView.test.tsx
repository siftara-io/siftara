import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { Inbox, InboxSection } from "../shared/window-api.ts";
import { InboxView } from "./InboxView.tsx";

const empty: InboxSection = { total: 0, messages: [] };
const inbox: Inbox = {
  profile: { name: "Daniel", preferences: "Family plans" },
  isSorting: false,
  unsorted: 2,
  lastRun: null,
  sections: { relevant: empty, uncertain: empty, "low-priority": empty },
};
const relevant: InboxSection = {
  total: 1,
  messages: [
    {
      id: 1,
      chat: "Family Group",
      sender: "Aunt Rose",
      sentAt: 1,
      text: 'Lunch? <img src="https://example.com/x.png"> https://example.com',
      category: "family",
      reason: "A family event",
    },
  ],
};

const render = (change: Partial<Inbox> = {}) =>
  renderToStaticMarkup(
    <InboxView
      inbox={{ ...inbox, ...change }}
      onSort={() => undefined}
      onSaveProfile={() => Promise.resolve()}
    />,
  );

test("asks what matters before anything can be sorted", () => {
  const page = render({ profile: null });
  expect(page).toContain("What matters to you?");
  expect(page).not.toContain("Sort now");
});

test("shows a message with its chat, category and reason", () => {
  const page = render({ sections: { ...inbox.sections, relevant } });
  expect(page).toContain("Relevant (1)");
  expect(page).toContain("Family Group");
  expect(page).toContain("Aunt Rose");
  expect(page).toContain("Why (family): A family event");
});

test("shows text only as text, without images or links", () => {
  const page = render({ sections: { ...inbox.sections, relevant } });
  expect(page).toContain("&lt;img");
  expect(page).not.toMatch(/<img|<a /);
});

test("low-priority messages are closed but counted", () => {
  const sections = { ...inbox.sections, "low-priority": relevant };
  const page = render({ sections });
  expect(page).toContain("Low priority (1)</summary>");
  expect(page).not.toContain("<details open");
});

test.each([
  ["while sorting", { isSorting: true }],
  ["with nothing new", { unsorted: 0 }],
])("cannot start sorting %s", (_case, change) => {
  expect(render(change)).toMatch(/<button[^>]*disabled[^>]*>Sort now/);
});

test("says what to do when the model is not running", () => {
  const lastRun = { finishedAt: 1, error: "model-unavailable" } as const;
  expect(render({ lastRun })).toContain("Open Ollama");
});
