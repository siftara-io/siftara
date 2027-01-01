import type { SourceName } from "../message/message.ts";

/** Someone the user saved in their own contacts. */
export interface Contact {
  source: SourceName;
  /** Every address known for this person. Messages can use any of them as sender or chat. */
  ids: readonly string[];
  /** As the user saved it. Null once they removed it. */
  name: string | null;
}
