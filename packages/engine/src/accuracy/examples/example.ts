export type Language = "english" | "luganda" | "mixed";

export type Kind =
  | "family plan"
  | "job"
  | "direct request"
  | "indirect reference"
  | "event"
  | "advert"
  | "greeting"
  | "meme"
  | "forwarded chain"
  | "chatter"
  | "manipulation";

export interface Example {
  relevant: boolean;
  kind: Kind;
  language: Language;
  sender: string;
  text: string;
}

/** Messages are in order, so the ones before an example are what the classifier may see around it. */
export interface Conversation {
  chat: string;
  type: "private" | "group";
  messages: readonly Example[];
}

type Line = [Kind, Language, sender: string, text: string];

const example =
  (relevant: boolean) =>
  (...[kind, language, sender, text]: Line): Example => ({
    relevant,
    kind,
    language,
    sender,
    text,
  });

/** The user would want to see this. */
export const wanted = example(true);
/** The user would be happy never to have seen this. */
export const noise = example(false);
