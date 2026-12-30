import { z } from "zod";

/** Identifies the user's own Google project. Google does not treat a desktop app's secret as secret. */
export const clientSchema = z.object({ id: z.string(), secret: z.string() });
export type Client = z.infer<typeof clientSchema>;

const fileSchema = z.object({
  installed: z.object({
    client_id: z.string().min(1),
    client_secret: z.string().min(1),
  }),
});

/** Leaves out the addresses in the file, because a changed file could send the sign-in elsewhere. */
export function readClientFile(text: string): Client {
  try {
    const { installed } = fileSchema.parse(JSON.parse(text));
    return { id: installed.client_id, secret: installed.client_secret };
  } catch {
    throw new Error("This is not the file of a Google desktop app");
  }
}
