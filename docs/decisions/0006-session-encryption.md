# 0006: Encrypt each WhatsApp session value with a key held by the Keychain

**Status:** Accepted, December 2026

## Context

Baileys can save its session in SQLite or in files, but both leave the keys readable. Whoever holds them can act as a linked device. We tried these ways to protect them inside Electron 45 on an Apple Silicon Mac:

| Option                                                                   | What we found                                                                                                                                           |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Encrypt each value, with a key protected by `safeStorage`                | Works with the built-in SQLite and adds about 0.02 ms per value.                                                                                        |
| Use an encrypted SQLite driver                                           | `better-sqlite3-multiple-ciphers` works without a custom build, but adds compiled code for each type of Mac, and its key would still need the Keychain. |
| Use the built-in SQLite's own encryption                                 | There is none. It silently ignores a password and writes a readable file.                                                                               |
| Encrypt each value with `safeStorage` directly, without a key of our own | Equal values give equal results, so it reveals which values match.                                                                                      |

## Decision

Create one random key per Mac and protect it with `safeStorage`. Encrypt every session value with that key using AES-256-GCM, tied to the record it belongs to, and store the results with the built-in SQLite in a file separate from the messages.

Use only the asynchronous `safeStorage` calls. The older ones are deprecated and freeze the app while macOS waits for an answer.

## Consequences

- There is nothing extra to compile, and a changed or swapped value is rejected instead of used.
- **Updating the app brings up a Keychain prompt.** Our builds have no Apple Developer certificate, so macOS treats each one as a different app and asks before sharing the key. Giving every build the same identifier did not avoid this. Restarting the same build does not ask.
- If the prompt is refused or left open, Siftara must keep the session, explain what is needed and offer to try again. It must never replace the key or start a new link by itself.
- Record names are not encrypted, and some contain phone numbers. They have the same protection as the messages: owner-only files and FileVault.
- A program already running as the same user may still be able to reach the key. Encryption protects copied files and backups, not a compromised Mac.
