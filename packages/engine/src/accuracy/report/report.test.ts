import { expect, test } from "vitest";
import { conversations } from "../examples/examples.ts";
import { evaluate, formatReport } from "./report.ts";
import { score } from "../score/score.ts";

test("labels every example once, in its place in the conversation", async () => {
  const seen: string[] = [];
  const results = await evaluate(conversations, ({ messages }, index) => {
    seen.push(messages[index]?.text ?? "");
    return Promise.resolve("uncertain");
  });
  const texts = conversations.flatMap(({ messages }) =>
    messages.map(({ text }) => text),
  );
  expect(seen).toEqual(texts);
  expect(results.map(({ example }) => example.text)).toEqual(texts);
});

test("can try a spread-out part of the examples", async () => {
  const label = () => Promise.resolve("uncertain" as const);
  const results = await evaluate(conversations, label, 10);
  const all = conversations.flatMap(({ messages }) => messages);
  expect(results.map(({ example }) => example)).toEqual(
    all.filter((_, at) => at % 10 === 0),
  );
});

test("the report shows both numbers and every mistake", () => {
  const example = {
    kind: "event",
    language: "english",
    sender: "Chairman",
  } as const;
  const report = formatReport(
    score([
      {
        label: "low-priority",
        example: { ...example, relevant: true, text: "Water will be off" },
      },
      {
        label: "relevant",
        example: { ...example, relevant: false, text: "Good morning" },
      },
    ]),
  );
  expect(report).toContain("Relevant messages missed: 1 of 1");
  expect(report).toContain("Wrongly shown as relevant: 1 of 1");
  expect(report).toContain("Water will be off");
  expect(report).toContain("Good morning");
  expect(report).toContain("Targets: not met");
});
