import { classificationSchema, type Classification } from "@siftara/core";
import { z } from "zod";
import type { ClassificationInput } from "../input.ts";
import type { LocalModel } from "../local-model/local-model.ts";
import { buildPrompt } from "../prompt/prompt.ts";
import { decideByRule } from "../rules/rules.ts";

const LOWEST_CONFIDENCE = 0.6;
const LONGEST_REASON = 200;

/** The reason comes first, because models judge better after putting it into words. */
const answerSchema = z.object({
  reason: classificationSchema.shape.reason,
  category: classificationSchema.shape.category,
  label: classificationSchema.shape.label,
  confidence: classificationSchema.shape.confidence,
});
const answerForm = z.toJSONSchema(answerSchema);

/** Throws ModelUnavailableError if the model cannot be asked. Any other doubt becomes "uncertain". */
export async function classify(
  input: ClassificationInput,
  model: Pick<LocalModel, "ask">,
): Promise<Classification> {
  const decided = decideByRule(input);
  if (decided) return decided;

  const answer = readAnswer(await model.ask(buildPrompt(input), answerForm));
  if (!answer) return unclear;
  return {
    ...answer,
    label: answer.confidence < LOWEST_CONFIDENCE ? "uncertain" : answer.label,
    reason: answer.reason.slice(0, LONGEST_REASON),
    decidedBy: "model",
  };
}

const unclear: Classification = {
  label: "uncertain",
  category: "other",
  reason: "The model gave no clear answer.",
  confidence: 0,
  decidedBy: "model",
};

/** Ollama should keep to the form, but its answer is checked again before it is trusted. */
function readAnswer(text: string): z.infer<typeof answerSchema> | undefined {
  try {
    return answerSchema.parse(JSON.parse(text));
  } catch {
    return undefined;
  }
}
