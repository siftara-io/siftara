import type { Classification, Label, Message } from "@siftara/core";
import type { ClassificationInput } from "../input.ts";

/** Decides the cases that need no model. The first rule that fits wins. */
export function decideByRule({
  message,
  chatPreference,
}: ClassificationInput): Classification | undefined {
  if (message.fromMe) return rule("low-priority", "You sent this message.");
  if (chatPreference === "ignored")
    return rule("low-priority", "You chose to ignore this chat.");
  if (chatPreference === "always-relevant")
    return rule("relevant", "You always want to see this chat.");
  if (message.content.kind === "deleted")
    return rule("low-priority", "The sender deleted this message.");
  if (message.mentionsMe) return rule("relevant", "It mentions you.");
  if (message.repliesToMe) return rule("relevant", "It replies to you.");
  return decideByContent(message);
}

/** Without any words there is nothing to judge, and doubt must never hide a message. */
function decideByContent({ content }: Message): Classification | undefined {
  if (content.kind === "undecrypted")
    return rule("uncertain", "This message could not be decrypted.");
  if (content.kind === "unsupported")
    return rule(
      "uncertain",
      `Siftara cannot read this: ${content.description}.`,
    );
  if (content.kind !== "media" || content.caption !== null) return undefined;
  return content.mediaType === "sticker"
    ? rule("low-priority", "It is a sticker.")
    : rule(
        "uncertain",
        `Siftara cannot read this: ${content.mediaType.replace("-", " ")}.`,
      );
}

function rule(label: Label, reason: string): Classification {
  return { label, category: "other", reason, confidence: 1, decidedBy: "rule" };
}
