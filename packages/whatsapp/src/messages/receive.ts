/**
 * # What to do when something arrives
 *
 * Handles new, edited and deleted messages, and group names.
 */

import type { SourceEvents } from "@siftara/core";
import {
  WAMessageStubType,
  type AuthenticationCreds,
  type GroupMetadata,
  type WAMessage,
  type WAMessageKey,
  type WAMessageUpdate,
  type WASocket,
} from "baileys";
import {
  isIgnoredChat,
  toChat,
  toContent,
  toMessage,
  toMessageRef,
} from "./convert.ts";
import {
  reportAddresses,
  reportContacts,
  type FindHiddenUser,
} from "../contacts/contacts.ts";
import { reportHistory } from "./history.ts";
import { SOURCE_NAME } from "../source-name.ts";

/** Passes on what arrives. It is given only the event stream, so it cannot act on the account. */
export function reportReceived(
  ev: WASocket["ev"],
  credentials: AuthenticationCreds,
  findHiddenUser: FindHiddenUser,
  events: SourceEvents,
): void {
  // Read each time, because linking fills it in later.
  const me = () => credentials.me ?? { id: "" };

  const reportMessage = (received: WAMessage) => {
    const message = toMessage(received, me());
    if (!message) return;
    reportAddresses(received.key, events);
    events.onMessage(message, toChat(message, received.key));
  };
  const reportDeleted = ({ remoteJid, id }: WAMessageKey) => {
    if (!remoteJid || !id || isIgnoredChat(remoteJid)) return;
    events.onDeleted({ source: SOURCE_NAME, chatId: remoteJid, messageId: id });
  };
  const reportChange = ({ key, update }: WAMessageUpdate) => {
    if (update.messageStubType === WAMessageStubType.REVOKE) {
      reportDeleted(key);
      return;
    }
    const ref = toMessageRef(key, me());
    const content = update.message && toContent(update.message);
    if (ref && content) events.onEdited(ref, content);
  };
  const reportGroup = ({ id, subject }: Partial<GroupMetadata>) => {
    if (!id || !subject) return;
    const source = SOURCE_NAME;
    events.onChat({ source, chatId: id, name: subject, type: "group" });
  };

  reportContacts(ev, findHiddenUser, events);
  reportHistory(ev, me, events);
  ev.on("messages.upsert", ({ messages }) => {
    messages.forEach(reportMessage);
  });
  ev.on("messages.update", (changes) => {
    changes.forEach(reportChange);
  });
  ev.on("messages.delete", (deleted) => {
    if ("keys" in deleted) deleted.keys.forEach(reportDeleted);
  });
  ev.on("groups.upsert", (groups) => {
    groups.forEach(reportGroup);
  });
  ev.on("groups.update", (groups) => {
    groups.forEach(reportGroup);
  });
}
