import type { MessageContent } from "@siftara/core";

/** The words of a message, or what it is when it has none. */
export function readableText(content: MessageContent): string {
  switch (content.kind) {
    case "text":
      return content.text;
    case "media":
      return `[${content.mediaType}] ${content.caption ?? ""}`.trim();
    case "unsupported":
      return `[${content.description}]`;
    default:
      return `[${content.kind}]`;
  }
}
