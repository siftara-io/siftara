import { expect, test } from "vitest";
import { classificationSchema, correctionSchema } from "../index.ts";

const classification = {
  label: "relevant",
  category: "family",
  reason: "A family event with a date.",
  confidence: 0.9,
  decidedBy: "model",
};

test("accepts a complete classification", () => {
  expect(classificationSchema.parse(classification)).toEqual(classification);
});

test.each([
  ["an invented label", { label: "urgent" }],
  ["an invented category", { category: "gossip" }],
  ["a missing reason", { reason: "" }],
  ["a confidence above 1", { confidence: 1.1 }],
  ["a confidence below 0", { confidence: -0.1 }],
])("rejects %s", (_case, change) => {
  expect(
    classificationSchema.safeParse({ ...classification, ...change }).success,
  ).toBe(false);
});

test("a correction names the message and its right label", () => {
  const correction = {
    ref: { source: "whatsapp", chatId: "c", senderId: "s", messageId: "m" },
    label: "low-priority",
    correctedAt: 1,
  };
  expect(correctionSchema.parse(correction)).toEqual(correction);
  expect(
    correctionSchema.safeParse({ ...correction, label: "unknown" }).success,
  ).toBe(false);
});
