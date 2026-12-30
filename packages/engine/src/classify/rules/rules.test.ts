import type { Label, Message } from "@siftara/core";
import { expect, test } from "vitest";
import { decideByRule } from "./rules.ts";
import { inputWith, messageWith } from "../testing.ts";

test.each<[string, Message, Label]>([
  ["mentions me", messageWith("@Daniel", { mentionsMe: true }), "relevant"],
  ["replies to me", messageWith("Yes", { repliesToMe: true }), "relevant"],
  ["is my own", messageWith("On my way", { fromMe: true }), "low-priority"],
  ["was deleted", messageWith({ kind: "deleted" }), "low-priority"],
  [
    "is a sticker",
    messageWith({ kind: "media", mediaType: "sticker", caption: null }),
    "low-priority",
  ],
  [
    "is a voice note",
    messageWith({ kind: "media", mediaType: "voice-note", caption: null }),
    "uncertain",
  ],
  ["cannot be decrypted", messageWith({ kind: "undecrypted" }), "uncertain"],
  [
    "is a poll",
    messageWith({ kind: "unsupported", description: "poll" }),
    "uncertain",
  ],
])("decides when a message %s", (_case, message, label) => {
  expect(decideByRule(inputWith(message))).toMatchObject({
    label,
    decidedBy: "rule",
  });
});

test("the chat preference comes first", () => {
  const decide = (
    message: Message,
    chatPreference: "ignored" | "always-relevant",
  ) => decideByRule(inputWith(message, { chatPreference }))?.label;
  const mention = messageWith("@Daniel", { mentionsMe: true });
  const sticker = messageWith({
    kind: "media",
    mediaType: "sticker",
    caption: null,
  });
  expect(decide(mention, "ignored")).toBe("low-priority");
  expect(decide(sticker, "always-relevant")).toBe("relevant");
});

test("a mention in a voice note still counts", () => {
  const message = messageWith(
    { kind: "media", mediaType: "voice-note", caption: null },
    { repliesToMe: true },
  );
  expect(decideByRule(inputWith(message))?.label).toBe("relevant");
});

test.each([
  messageWith("Lunch on Sunday?"),
  messageWith({ kind: "media", mediaType: "image", caption: "The venue" }),
])("leaves readable text to the model", (message) => {
  expect(decideByRule(inputWith(message))).toBeUndefined();
});
