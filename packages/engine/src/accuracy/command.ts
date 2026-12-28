import { conversations } from "./examples.ts";
import { evaluate, formatReport } from "./report.ts";
import { score } from "./score.ts";

// The starting point to beat: it misses nothing, but leaves all the work to the user.
const results = await evaluate(conversations, () =>
  Promise.resolve("uncertain"),
);
console.log("Baseline: every message is uncertain\n");
console.log(formatReport(score(results)));
