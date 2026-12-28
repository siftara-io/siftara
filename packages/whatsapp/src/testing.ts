import type { KeyProtector } from "./session/key-protector.ts";

/** Stands in for the Keychain: reversible, but the key is not stored as it is. */
export const fakeProtector: KeyProtector = {
  protect: (key) => Promise.resolve(Buffer.from(key).reverse()),
  unprotect: (bytes) =>
    Promise.resolve(Buffer.from(bytes).reverse().toString()),
};

export const refusingProtector: KeyProtector = {
  protect: () => Promise.reject(new Error("refused")),
  unprotect: () => Promise.reject(new Error("refused")),
};
