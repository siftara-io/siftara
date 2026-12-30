import type { Label } from "@siftara/core";
import type { Example } from "../examples/example.ts";

/** From the success targets in docs/roadmap.md. */
export const targets = { keptShare: 0.95, relevantShare: 0.7 };

export interface Result {
  example: Example;
  label: Label;
}

export interface Score {
  wanted: number;
  /** Wanted messages called low priority: the worst kind of mistake. */
  missed: readonly Result[];
  shownAsRelevant: number;
  wronglyRelevant: readonly Result[];
  uncertain: number;
  /** Of the wanted messages, how many were labelled relevant or uncertain. */
  keptShare: number;
  /** Of the messages labelled relevant, how many really were. */
  relevantShare: number;
  meetsTargets: boolean;
}

export function score(results: readonly Result[]): Score {
  const wanted = results.filter(({ example }) => example.relevant);
  const missed = wanted.filter(({ label }) => label === "low-priority");
  const relevant = results.filter(({ label }) => label === "relevant");
  const wronglyRelevant = relevant.filter(({ example }) => !example.relevant);
  const keptShare = share(wanted.length - missed.length, wanted.length);
  const relevantShare = share(
    relevant.length - wronglyRelevant.length,
    relevant.length,
  );
  return {
    wanted: wanted.length,
    missed,
    shownAsRelevant: relevant.length,
    wronglyRelevant,
    uncertain: results.filter(({ label }) => label === "uncertain").length,
    keptShare,
    relevantShare,
    meetsTargets:
      keptShare >= targets.keptShare && relevantShare >= targets.relevantShare,
  };
}

/** Nothing out of nothing counts as zero, so that doing nothing never looks like success. */
function share(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}
