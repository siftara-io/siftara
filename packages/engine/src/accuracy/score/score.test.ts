import { expect, test } from "vitest";
import { score, type Result } from "./score.ts";

const result = (
  relevant: boolean,
  label: Result["label"],
  kind: Result["example"]["kind"] = "job",
): Result => ({
  label,
  example: { relevant, kind, language: "english", sender: "A", text: "t" },
});

test("counts what was missed and what was wrongly shown", () => {
  const results = [
    result(true, "relevant"),
    result(true, "uncertain"),
    result(true, "low-priority"),
    result(false, "relevant"),
    result(false, "uncertain"),
    result(false, "low-priority"),
  ];
  expect(score(results)).toMatchObject({
    wanted: 3,
    missed: [results[2]],
    shownAsRelevant: 2,
    wronglyRelevant: [results[3]],
    uncertain: 2,
    keptShare: 2 / 3,
    relevantShare: 1 / 2,
    meetsTargets: false,
  });
});

test("meets the targets only when both do", () => {
  const right = Array.from({ length: 19 }, () => result(true, "relevant"));
  const oneMissed = [...right, result(true, "low-priority")];
  expect(score(oneMissed).meetsTargets).toBe(true);
  expect(score([...oneMissed, result(true, "low-priority")]).meetsTargets).toBe(
    false,
  );
  const noisy = Array.from({ length: 9 }, () => result(false, "relevant"));
  expect(score([...right, ...noisy]).meetsTargets).toBe(false);
});

test("hiding everything or showing nothing as relevant is not a success", () => {
  expect(score([result(true, "low-priority")]).meetsTargets).toBe(false);
  expect(score([result(true, "uncertain")]).meetsTargets).toBe(false);
});
