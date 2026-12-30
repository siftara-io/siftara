import { z } from "zod";

/** Whether marking a message as done also marks it as read in WhatsApp. */
export const markReadSettingsSchema = z.strictObject({
  personal: z.boolean(),
  groups: z.boolean(),
});
export type MarkReadSettings = z.infer<typeof markReadSettingsSchema>;
