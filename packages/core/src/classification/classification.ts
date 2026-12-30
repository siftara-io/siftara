import { z } from "zod";
import { messageRefSchema, timestampSchema } from "../message/message.ts";

export const labelSchema = z.enum(["relevant", "uncertain", "low-priority"]);
export type Label = z.infer<typeof labelSchema>;

export const categorySchema = z.enum([
  "family",
  "job",
  "event",
  "request",
  "news",
  "social",
  "other",
]);
export type Category = z.infer<typeof categorySchema>;

export const classificationSchema = z.strictObject({
  label: labelSchema,
  category: categorySchema,
  reason: z.string().min(1),
  confidence: z.number().min(0).max(1),
  decidedBy: z.enum(["rule", "model"]),
});
export type Classification = z.infer<typeof classificationSchema>;

/** The user's feedback on a classification. */
export const correctionSchema = z.strictObject({
  ref: messageRefSchema,
  label: labelSchema,
  correctedAt: timestampSchema,
});
export type Correction = z.infer<typeof correctionSchema>;
