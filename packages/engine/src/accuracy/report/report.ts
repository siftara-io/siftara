import type { Label } from "@siftara/core";
import type { Conversation } from "../examples/example.ts";
import { targets, type Result, type Score } from "../score/score.ts";

/** Labels the message at this position. The ones before it are its context. */
export type LabelExample = (
  conversation: Conversation,
  index: number,
) => Promise<Label>;

/** One at a time, as in a real run, so that the time taken means something. A higher `every` skips examples. */
export async function evaluate(
  conversations: readonly Conversation[],
  labelExample: LabelExample,
  every = 1,
): Promise<Result[]> {
  let position = 0;
  const results: Result[] = [];
  for (const conversation of conversations) {
    for (const [index, example] of conversation.messages.entries()) {
      if (position++ % every !== 0) continue;
      const label = await labelExample(conversation, index);
      results.push({ example, label });
    }
  }
  return results;
}

export function formatReport(result: Score): string {
  const { missed, wronglyRelevant } = result;
  return [
    `Relevant messages missed: ${String(missed.length)} of ${String(result.wanted)}`,
    `  kept ${percent(result.keptShare)}, target ${percent(targets.keptShare)}`,
    ...missed.map(describe),
    `Wrongly shown as relevant: ${String(wronglyRelevant.length)} of ${String(result.shownAsRelevant)}`,
    `  right ${percent(result.relevantShare)}, target ${percent(targets.relevantShare)}`,
    ...wronglyRelevant.map(describe),
    `Left uncertain: ${String(result.uncertain)}`,
    `Targets: ${result.meetsTargets ? "met" : "not met"}`,
  ].join("\n");
}

function describe({ example }: Result): string {
  return `  - [${example.kind}, ${example.language}] ${example.text}`;
}

/** Rounded down, so that a target never looks met when it is not. */
function percent(share: number): string {
  return `${String(Math.floor(share * 100))}%`;
}
