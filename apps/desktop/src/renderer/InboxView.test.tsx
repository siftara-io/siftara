import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { Inbox, InboxSection } from "../shared/window-api.ts";
import { InboxView } from "./InboxView.tsx";
import type { View } from "./views.ts";

const empty: InboxSection = { total: 0, messages: [] };
const inbox: Inbox = {
  profile: { name: "Daniel", preferences: "Family plans" },
  isSorting: false,
  unsorted: 2,
  lastRun: null,
  personal: empty,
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
      why: { category: "family", reason: "A family event" },
      opensChat: false,
    },
  ],
};

const render = (change: Partial<Inbox> = {}, view: View = "relevant") =>
  renderToStaticMarkup(
    <InboxView
      inbox={{ ...inbox, ...change }}
      view={view}
      onSort={() => undefined}
      onOpen={() => undefined}
      onSaveProfile={() => Promise.resolve()}
    />,
  );

test("asks what matters before anything can be sorted", () => {
  const page = render({ profile: null });
  expect(page).toContain("What matters to you?");
  expect(page).not.toContain("Sort now");
  expect(render({ profile: null }, "personal")).not.toContain("What matters");
});

test("shows a message with its chat, category and reason", () => {
  const page = render({ sections: { ...inbox.sections, relevant } });
  expect(page).toContain("Relevant</h2>");
  expect(page).toContain("Family Group");
  expect(page).toContain("Aunt Rose");
  expect(page).toContain("family</span> A family event");
});

test("shows personal messages without a reason or sorting", () => {
  const [message] = relevant.messages;
  if (!message) throw new Error("There is no example");
  const personal = {
    total: 1,
    messages: [{ ...message, chat: "Grace", sender: null, why: null }],
  };
  const page = render({ personal }, "personal");
  expect(page).toContain("Grace");
  expect(page).not.toContain("A family event");
  expect(page).not.toContain("Sort now");
});

test("folds a long message, and says so", () => {
  const [message] = relevant.messages;
  if (!message) throw new Error("There is no example");
  const page = (text: string) => {
    const section = { total: 1, messages: [{ ...message, text }] };
    return render({ sections: { ...inbox.sections, relevant: section } });
  };
  expect(page("Short")).not.toContain("Show all");
  expect(page("Long ".repeat(200))).toContain("Show all</button>");
});

test("shows text only as text, without images or links", () => {
  const page = render({ sections: { ...inbox.sections, relevant } });
  expect(page).toContain("&lt;img");
  expect(page).not.toMatch(/<img|<a /);
});

test("says whether WhatsApp opens the chat or only its app", () => {
  const [message] = relevant.messages;
  if (!message) throw new Error("There is no example");
  const page = (opensChat: boolean) => {
    const section = { total: 1, messages: [{ ...message, opensChat }] };
    return render({ sections: { ...inbox.sections, relevant: section } });
  };
  expect(page(true)).toContain("Open chat in WhatsApp</button>");
  expect(page(false)).toContain("Look for “Family Group” there.");
  expect(page(false)).toContain("Open WhatsApp</button>");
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
