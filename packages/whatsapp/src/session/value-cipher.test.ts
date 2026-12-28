import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { ValueCipher } from "./value-cipher.ts";

const cipher = new ValueCipher(randomBytes(32));

test("returns what was encrypted", () => {
  expect(cipher.decrypt(cipher.encrypt("héllo", "a"), "a")).toBe("héllo");
});

test("equal values do not look equal once encrypted", () => {
  expect(cipher.encrypt("same", "a")).not.toEqual(cipher.encrypt("same", "a"));
});

test("rejects a value that was changed, moved or encrypted with another key", () => {
  const encrypted = cipher.encrypt("secret", "a");
  const changed = Buffer.concat([
    encrypted.subarray(0, -1),
    Buffer.of(encrypted.readUInt8(encrypted.length - 1) ^ 1),
  ]);
  expect(() => cipher.decrypt(changed, "a")).toThrow();
  expect(() => cipher.decrypt(encrypted, "b")).toThrow();
  expect(() =>
    new ValueCipher(randomBytes(32)).decrypt(encrypted, "a"),
  ).toThrow();
  expect(() => cipher.decrypt(Buffer.alloc(3), "a")).toThrow();
});
