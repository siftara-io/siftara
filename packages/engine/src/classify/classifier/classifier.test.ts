import { expect, test, vi } from "vitest";
import { classify } from "./classifier.ts";
import { ModelUnavailableError } from "../local-model/local-model.ts";
import { inputWith, messageWith } from "../testing.ts";

const good = {
  reason: "A family event with a date.",
  category: "family",
  label: "relevant",
  confidence: 0.9,
};
const input = inputWith(messageWith("Lunch on Sunday?"));
const answering = (answer: unknown) => ({
  ask: vi.fn(() =>
    Promise.resolve(
      typeof answer === "string" ? answer : JSON.stringify(answer),
    ),
  ),
});

test("uses a clear answer from the model", async () => {
  await expect(classify(input, answering(good))).resolves.toEqual({
    ...good,
    decidedBy: "model",
  });
});

test("does not ask the model when a rule decides", async () => {
  const model = answering(good);
  const mention = inputWith(messageWith("@Daniel", { mentionsMe: true }));
  await expect(classify(mention, model)).resolves.toMatchObject({
    decidedBy: "rule",
  });
  expect(model.ask).not.toHaveBeenCalled();
});

test.each([
  ["empty", ""],
  ["not JSON", "This is relevant."],
  ["cut off", '{"label": "low-prio'],
  ["missing a part", { ...good, label: undefined }],
  ["an invented label", { ...good, label: "spam" }],
  ["an impossible confidence", { ...good, confidence: 7 }],
  ["unsure", { ...good, label: "low-priority", confidence: 0.4 }],
])("an answer that is %s becomes uncertain", async (_case, answer) => {
  const result = await classify(input, answering(answer));
  expect(result.label).toBe("uncertain");
  expect(result.reason).not.toBe("");
});

test("a very long reason is shortened", async () => {
  const answer = { ...good, reason: "because ".repeat(200) };
  const { reason } = await classify(input, answering(answer));
  expect(reason.length).toBeLessThanOrEqual(200);
});

test("a model that is not running is reported, not hidden as a label", async () => {
  const model = {
    ask: () => Promise.reject(new ModelUnavailableError("off")),
  };
  await expect(classify(input, model)).rejects.toThrow(ModelUnavailableError);
});
