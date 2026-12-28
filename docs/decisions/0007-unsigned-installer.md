# 0007: Release without a paid Apple signature for now

**Status:** Proposed, December 2026

## Context

Apple charges a yearly fee for the certificate that lets a downloaded app open without a warning. Siftara is for one person, and its first trial uses a secondary account.

## Decision

Build one installer that works on Apple Silicon and Intel Macs, without an Apple certificate. Look at paying for one again after the week-long trial, or before anyone else installs Siftara.

## Consequences

- macOS blocks a downloaded copy the first time. The owner has to allow it under **System Settings > Privacy & Security**.
- Every update brings up a Keychain prompt, as described in [0006](0006-session-encryption.md).
- The oldest supported version is macOS 13, which is the oldest that our version of Electron runs on.
- An installed copy cannot be used to run other code as Siftara, because Electron's options for that are switched off in the installer.
