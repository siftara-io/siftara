import type { KeyProtector } from "@siftara/engine";
import { safeStorage } from "electron";

/** The older synchronous calls would freeze the app while macOS asks for permission. */
export const keychain: KeyProtector = {
  protect: (key) => safeStorage.encryptStringAsync(key),
  unprotect: async (protectedKey) => {
    const bytes = Buffer.from(protectedKey);
    return (await safeStorage.decryptStringAsync(bytes)).result;
  },
};
