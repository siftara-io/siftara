import { EventEmitter } from "node:events";
import type { Contact, SourceEvents } from "@siftara/core";
import type { WAMessageKey, WASocket } from "baileys";
import { expect, test } from "vitest";
import { reportAddresses, reportContacts } from "./contacts.ts";

const PHONE = "256000000002@s.whatsapp.net";

function receive(event: string, data: unknown): Contact[] {
  const reported: Contact[] = [];
  const events: Partial<SourceEvents> = {
    onContacts: (contacts) => void reported.push(...contacts),
  };
  const ev = new EventEmitter();
  reportContacts(
    ev as unknown as WASocket["ev"],
    (phone) => (phone === "256000000002" ? "77" : undefined),
    events as SourceEvents,
  );
  ev.emit(event, data);
  return reported;
}
const contact = (ids: string[], name: string | null) => ({
  source: "whatsapp",
  ids,
  name,
});

test("reports a saved name under every address of the person", () => {
  expect(
    receive("contacts.upsert", [
      { id: PHONE, name: "Aunt Rose", phoneNumber: PHONE },
      { id: "256000000003@s.whatsapp.net", lid: "88@lid", name: "Joan" },
      { id: "99@lid", name: "Peter" },
    ]),
  ).toEqual([
    contact([PHONE, "77@lid"], "Aunt Rose"),
    contact(["256000000003@s.whatsapp.net", "88@lid"], "Joan"),
    contact(["99@lid"], "Peter"),
  ]);
});

test("also finds contacts that arrive with the history, but not groups", () => {
  const contacts = [
    { id: "99@lid", name: "Peter" },
    { id: "family@g.us", name: "Family" },
    { id: "88@lid", notify: "joan 🎉" },
  ];
  expect(receive("messaging-history.set", { contacts })).toEqual([
    contact(["99@lid"], "Peter"),
  ]);
});

test("reports a removed contact, and ignores names people chose themselves", () => {
  const changes = [
    { id: "99@lid", name: undefined, notify: undefined },
    { id: "88@lid", notify: "joan 🎉" },
    { id: "77@lid", imgUrl: "changed" },
  ];
  expect(receive("contacts.update", changes)).toEqual([
    contact(["99@lid"], null),
  ]);
  expect(receive("contacts.upsert", [{ id: "88@lid" }])).toEqual([]);
});

test.each<[string, WAMessageKey, string[][]]>([
  [
    "in a private chat",
    { remoteJid: "77@lid", remoteJidAlt: PHONE },
    [["whatsapp", "77@lid", PHONE]],
  ],
  [
    "in a group",
    {
      remoteJid: "family@g.us",
      participant: "77@lid",
      participantAlt: "256000000002:3@s.whatsapp.net",
    },
    [["whatsapp", "77@lid", PHONE]],
  ],
  ["of mine", { remoteJid: "77@lid", remoteJidAlt: PHONE, fromMe: true }, []],
  ["with one address", { remoteJid: "77@lid" }, []],
])("learns both addresses from a message %s", (_case, key, expected) => {
  const reported: string[][] = [];
  const events: Partial<SourceEvents> = {
    onSameContact: (...ids) => void reported.push(ids),
  };
  reportAddresses(key, events as SourceEvents);
  expect(reported).toEqual(expected);
});
