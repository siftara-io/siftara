/**
 * # The names you saved in your contacts
 *
 * One person can have two addresses: their phone number, and one that hides it. We save the name
 * under both, so it is found whichever one a message uses.
 */

import type { Contact, SourceEvents } from "@siftara/core";
import {
  isJidGroup,
  isPnUser,
  jidDecode,
  jidNormalizedUser,
  type Contact as ReceivedContact,
  type WAMessageKey,
  type WASocket,
} from "baileys";
import { SOURCE_NAME } from "../source-name.ts";

/** Finds the address that hides a phone number, if WhatsApp gave it before. */
export type FindHiddenUser = (phone: string) => string | undefined;

/** Passes on the names from the user's own contacts, never the ones people chose for themselves. */
export function reportContacts(
  ev: WASocket["ev"],
  findHiddenUser: FindHiddenUser,
  events: SourceEvents,
): void {
  const toContact = (received: Partial<ReceivedContact>): Contact => ({
    source: SOURCE_NAME,
    ids: addressesOf(received, findHiddenUser),
    name: received.name || null,
  });
  const report = (received: readonly Partial<ReceivedContact>[]) => {
    const contacts = received.map(toContact).filter(({ ids }) => ids.length);
    if (contacts.length > 0) events.onContacts(contacts);
  };
  const reportNamed = (received: readonly Partial<ReceivedContact>[]) => {
    report(received.filter(({ name }) => name));
  };

  ev.on("contacts.upsert", reportNamed);
  // Just after linking, Baileys can put contacts together with the history.
  ev.on("messaging-history.set", ({ contacts }) => {
    reportNamed(contacts);
  });
  // Most of these are about pictures. Only a removed contact has a name that is undefined.
  ev.on("contacts.update", (changes) => {
    report(changes.filter((change) => "name" in change));
  });
}

/** A contact can be known by phone number only, until their message shows the address that hides it. */
export function reportAddresses(key: WAMessageKey, events: SourceEvents): void {
  const [id, otherId] = isJidGroup(key.remoteJid ?? undefined)
    ? [key.participant, key.participantAlt]
    : [key.remoteJid, key.remoteJidAlt];
  // In my own messages the second address can be mine.
  if (!id || !otherId || key.fromMe) return;
  events.onSameContact(SOURCE_NAME, id, jidNormalizedUser(otherId));
}

function addressesOf(
  { id, lid, phoneNumber }: Partial<ReceivedContact>,
  findHiddenUser: FindHiddenUser,
): string[] {
  const given = [id, lid, phoneNumber]
    .filter((address) => address !== undefined && !isJidGroup(address))
    .map((address) => jidNormalizedUser(address))
    .filter(Boolean);
  const hidden = given.filter(isPhoneAddress).flatMap((address) => {
    const user = findHiddenUser(jidDecode(address)?.user ?? "");
    return user ? `${user}@lid` : [];
  });
  return [...new Set([...given, ...hidden])];
}

const isPhoneAddress = (address: string) => isPnUser(address) === true;
