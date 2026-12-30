// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { render as show, screen, userEvent } from "@/test/dom.ts";
import type { Inbox, InboxSection } from "@shared/window-api.ts";
import { inbox, message } from "@/test/fixtures.ts";
import { MessagesPage } from "./MessagesPage.tsx";
import type { MessageView } from "@/features/inbox/views.ts";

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
      canBeFound: true,
    },
  ],
};

const render = (change: Partial<Inbox> = {}, view: MessageView = "relevant") =>
  renderToStaticMarkup(
    <MessagesPage
      inbox={{ ...inbox, ...change }}
      view={view}
      onSort={() => undefined}
      onOpen={() => undefined}
      onFind={() => Promise.resolve()}
      onSetDone={() => Promise.resolve()}
    />,
  );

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

test("a message can be marked as done, alone or with the whole list", () => {
  const page = render({ sections: { ...inbox.sections, relevant } });
  expect(page).toContain("Done</button>");
  expect(page).toContain("Mark all as done</button>");
  expect(render()).not.toContain("Mark all");
});

test("never offers to mark messages that are not on the screen", () => {
  const section = { ...relevant, total: 250 };
  const page = render({ sections: { ...inbox.sections, relevant: section } });
  expect(page).toContain("Mark these 1 as done</button>");
  expect(page).not.toContain("Mark all");
});

test("a done message can only be put back", () => {
  const page = render({ done: relevant, profile: null }, "done");
  expect(page).toContain("Put back</button>");
  expect(page).not.toContain("Mark all");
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

test.each([
  ["a person", true, true, ["Open chat in WhatsApp", "Find in WhatsApp"]],
  ["a photo from a person", true, false, ["Open chat in WhatsApp"]],
  ["a group", false, true, ["Find in WhatsApp"]],
  ["a photo in a group", false, false, ["Open WhatsApp"]],
])(
  "offers what WhatsApp can do for %s",
  (_case, opensChat, canBeFound, links) => {
    const [message] = relevant.messages;
    if (!message) throw new Error("There is no example");
    const section = {
      total: 1,
      messages: [{ ...message, opensChat, canBeFound }],
    };
    const page = render({ sections: { ...inbox.sections, relevant: section } });
    const shown = [...page.matchAll(/>([^<>]*WhatsApp)<\/button>/g)];
    expect(shown.map(([, text]) => text)).toEqual(links);
  },
);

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

const markAll = async (onSetDone: () => Promise<void>) => {
  show(
    <MessagesPage
      inbox={{ ...inbox, sections: { ...inbox.sections, relevant } }}
      view="relevant"
      onSort={() => undefined}
      onOpen={() => undefined}
      onFind={() => Promise.resolve()}
      onSetDone={onSetDone}
    />,
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Mark all as done" }),
  );
};

test("undo puts back exactly what was marked", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  await markAll(onSetDone);
  await userEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(onSetDone.mock.calls).toEqual([
    [[1], true],
    [[1], false],
  ]);
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByText(/put back\./)).toBeNull();
});

test("says when marking failed", async () => {
  await markAll(() => Promise.reject(new Error("full disk")));
  expect(screen.getByText(/could not be saved/)).toBeDefined();
});

const three: InboxSection = {
  total: 3,
  messages: [1, 2, 3].map((id) => ({
    ...message,
    id,
    chat: `Chat ${String(id)}`,
  })),
};
const showList = (
  view: MessageView,
  onSetDone: () => Promise<void>,
  personal = three,
) => (
  <MessagesPage
    inbox={{ ...inbox, personal, done: three }}
    view={view}
    onSort={() => undefined}
    onOpen={() => undefined}
    onFind={() => Promise.resolve()}
    onSetDone={onSetDone}
  />
);
const tick = (id: number) =>
  userEvent.click(
    screen.getByRole("checkbox", { name: new RegExp(`Chat ${String(id)}`) }),
  );
const ticked = () => screen.queryAllByRole("checkbox", { checked: true });

test.each([
  ["personal", "Mark as done", true],
  ["done", "Put back", false],
] as const)(
  "in the %s list, acts on only the selected messages",
  async (view, action, isDone) => {
    const onSetDone = vi.fn(() => Promise.resolve());
    const { rerender } = show(showList(view, onSetDone));
    expect(screen.queryByRole("button", { name: action })).toBeNull();
    await tick(1);
    await tick(2);
    await tick(3);
    await tick(2);
    expect(screen.getByText("2 selected")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: action }));
    expect(onSetDone).toHaveBeenCalledExactlyOnceWith([1, 3], isDone);

    // They leave this list, and must not be selected if they return to it.
    rerender(showList("relevant", onSetDone));
    rerender(showList(view, onSetDone));
    expect(ticked()).toHaveLength(0);
  },
);

test("a selection can be cleared, and survives a failure", async () => {
  const onSetDone = vi.fn(() => Promise.reject(new Error("full disk")));
  show(showList("personal", onSetDone));
  await tick(1);
  await userEvent.click(screen.getByRole("button", { name: "Mark as done" }));
  expect(screen.getByText(/could not be saved/)).toBeDefined();
  expect(ticked()).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(ticked()).toHaveLength(0);
});

test("never marks a selected message that has left the screen", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  const { rerender } = show(showList("personal", onSetDone));
  await tick(1);
  await tick(2);
  const left = { total: 2, messages: three.messages.slice(1) };
  rerender(showList("personal", onSetDone, left));
  expect(screen.getByText("1 selected")).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "Mark as done" }));
  expect(onSetDone).toHaveBeenCalledExactlyOnceWith([2], true);
});
