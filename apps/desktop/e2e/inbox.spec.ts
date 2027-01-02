import type { Page } from "@playwright/test";
import { expect, test } from "./siftara.ts";

const list = (window: Page, name: string) =>
  window.getByRole("navigation").getByRole("button", { name });
/** The chats in a list, or the messages of the chat that is open. */
const messagesIn = (window: Page) =>
  window.getByRole("main").getByRole("listitem");
const openChat = (window: Page, name: string) =>
  window.getByRole("button", { name: `Open: ${name}` }).click();

async function sayWhatMatters(window: Page): Promise<void> {
  await list(window, "What matters to you").click();
  await window.getByLabel("What people call you").fill("Daniel");
  await window.getByLabel(/What matters to you, and/).fill("Engineering jobs.");
  await window.getByRole("button", { name: "Save" }).click();
  await expect(window.getByText("Saved.")).toBeVisible();
}

test("a message marked as done stays done after a restart, until the list is emptied", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  await list(siftara.window, "Personal").click();
  await expect(messagesIn(siftara.window)).toHaveCount(1);
  await openChat(siftara.window, "Grace");
  await expect(messagesIn(siftara.window)).toHaveCount(2);
  const markDone = siftara.window.getByRole("button", { name: /^Done: Grace/ });
  await markDone.first().click();
  await expect(messagesIn(siftara.window)).toHaveCount(1);
  await siftara.window.getByRole("button", { name: "Undo" }).click();
  await expect(messagesIn(siftara.window)).toHaveCount(2);
  await markDone.first().click();
  await expect(messagesIn(siftara.window)).toHaveCount(1);

  await siftara.reopen();
  await list(siftara.window, "Done").click();
  await expect(messagesIn(siftara.window)).toContainText([
    "Are you still coming tomorrow?",
  ]);
  await siftara.window.getByRole("button", { name: "Empty this list" }).click();
  await siftara.window.getByRole("button", { name: "Erase" }).click();
  await expect(messagesIn(siftara.window)).toHaveCount(0);
  await list(siftara.window, "Personal").click();
  await openChat(siftara.window, "Grace, 1 message");
  await expect(messagesIn(siftara.window)).toHaveCount(1);
});

test("several messages can be selected and marked as done together", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  const { window } = siftara;
  await list(window, "Personal").click();
  await openChat(window, "Grace");
  for (const box of await window.getByRole("checkbox").all()) await box.check();
  await window.getByRole("button", { name: "Mark as done" }).click();
  await expect(messagesIn(window)).toHaveCount(0);
  await expect(
    window.getByText(
      "2 messages marked as done, and soon as read in WhatsApp.",
    ),
  ).toBeVisible();
  await window.getByRole("button", { name: "Undo" }).click();
  await openChat(window, "Grace");
  await expect(messagesIn(window)).toHaveCount(2);
  await expect(window.getByRole("checkbox", { checked: true })).toHaveCount(0);
});

test("a pinned message stays after its chat is done and erased", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  await list(siftara.window, "Personal").click();
  await openChat(siftara.window, "Grace");
  await messagesIn(siftara.window)
    .filter({ hasText: "Mum is asking" })
    .getByRole("button", { name: /^Pin/ })
    .click();
  await siftara.window
    .getByRole("button", { name: "Mark all as done" })
    .click();
  await list(siftara.window, "Done").click();
  await expect(messagesIn(siftara.window)).toContainText("Are you still");
  await siftara.window.getByRole("button", { name: "Empty this list" }).click();
  await siftara.window.getByRole("button", { name: "Erase" }).click();
  await expect(messagesIn(siftara.window)).toHaveCount(0);

  await siftara.reopen();
  await list(siftara.window, "Pinned").click();
  await expect(messagesIn(siftara.window)).toHaveCount(1);
  await expect(messagesIn(siftara.window)).toContainText("Mum is asking");
});

test("a followed group shows everything without sorting, also after a restart", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  await list(siftara.window, "Followed groups").click();
  await expect(messagesIn(siftara.window)).toHaveCount(0);
  await siftara.window.getByRole("searchbox").fill("tech");
  await siftara.window
    .getByRole("group", { name: "Groups to follow" })
    .getByText("Tech Jobs")
    .click();
  await expect(messagesIn(siftara.window)).toHaveCount(1);

  await siftara.reopen();
  await list(siftara.window, "Followed groups").click();
  await openChat(siftara.window, "Tech Jobs, 2 messages");
  await expect(messagesIn(siftara.window)).toHaveCount(2);
});

test("a blocked person stays hidden after a restart, until unblocked", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  await list(siftara.window, "Personal").click();
  await openChat(siftara.window, "Grace");
  await siftara.window
    .getByRole("button", { name: "Block Grace" })
    .first()
    .click();
  await siftara.window
    .getByRole("button", { name: "Block", exact: true })
    .click();
  await expect(messagesIn(siftara.window)).toHaveCount(0);

  await siftara.reopen();
  await list(siftara.window, "Personal").click();
  await expect(messagesIn(siftara.window)).toHaveCount(0);
  await list(siftara.window, "Settings").click();
  await siftara.window.getByRole("button", { name: "Unblock Grace" }).click();
  await list(siftara.window, "Personal").click();
  await openChat(siftara.window, "Grace, 2 messages");
});

test("sorts group messages by what matters to the user", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  const { window } = siftara;
  await siftara.useModelThatLikes("engineer");
  await list(window, "Relevant").click();
  await expect(
    window.getByRole("heading", { name: "What matters to you?" }),
  ).toBeVisible();
  await sayWhatMatters(window);

  await list(window, "Relevant").click();
  await window.getByRole("button", { name: "Sort now" }).click();
  await expect(window.getByText("Everything is sorted.")).toBeVisible();
  await expect(messagesIn(window)).toHaveCount(1);
  await expect(messagesIn(window)).toContainText("Senior engineer wanted");
  await openChat(window, "Tech Jobs");
  await expect(messagesIn(window)).toContainText("It is about work.");
  await list(window, "Low priority").click();
  await expect(messagesIn(window)).toContainText("Good morning everyone");
});

test("says what to do when the model is not running, and loses nothing", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  const { window } = siftara;
  await sayWhatMatters(window);
  await list(window, "Relevant").click();
  await window.getByRole("button", { name: "Sort now" }).click();
  await expect(window.getByRole("alert")).toContainText("Open Ollama");
  await expect(window.getByText("2 waiting to be sorted.")).toBeVisible();
});

test("opens the chat, or copies words to search for, only when asked", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  const { window } = siftara;
  await list(window, "Personal").click();
  await openChat(window, "Grace");
  expect(await siftara.outside()).toEqual({ opened: [], copied: [] });
  const click = (name: string) =>
    messagesIn(window).first().getByRole("button", { name }).click();
  await click("Open chat in WhatsApp");
  await click("Find in WhatsApp");
  await expect(window.getByText("Copied.")).toBeVisible();
  expect(await siftara.outside()).toEqual({
    opened: ["whatsapp://send?phone=256700000000", "whatsapp://"],
    copied: ["Are you still coming tomorrow?"],
  });
});

test("marking as read in WhatsApp is on until it is turned off", async ({
  siftara,
}) => {
  await siftara.openWithMessages();
  const box = () =>
    siftara.window.getByRole("checkbox", { name: "Personal messages" });
  await list(siftara.window, "Settings").click();
  await expect(box()).toBeChecked();
  await expect(
    siftara.window.getByRole("checkbox", { name: "Group messages" }),
  ).toBeChecked();
  await box().click();

  await siftara.reopen();
  await list(siftara.window, "Settings").click();
  await expect(box()).not.toBeChecked();
  await list(siftara.window, "Personal").click();
  await siftara.window
    .getByRole("button", { name: "Done: Grace, 2 messages" })
    .click();
  await expect(
    siftara.window.getByText("2 messages marked as done."),
  ).toBeVisible();
});

test("remembers the theme after a restart", async ({ siftara }) => {
  await siftara.openWithMessages();
  await siftara.window.getByText("Dark", { exact: true }).click();
  await expect(siftara.window.locator("html")).toHaveAttribute(
    "data-theme",
    "dark",
  );
  await siftara.reopen();
  await expect(
    siftara.window.getByRole("radio", { name: "Dark" }),
  ).toBeChecked();
});
