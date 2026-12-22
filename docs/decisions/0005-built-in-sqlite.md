# 0005: Store data with Node's built-in SQLite

**Status:** Accepted, December 2026

## Context

Popular SQLite packages include compiled code that must be built separately for Electron and for each type of Mac. Node.js now includes SQLite, and it works inside the Electron version we use.

## Decision

Use the built-in SQLite, with short handwritten SQL and numbered migrations.

## Consequences

- There is nothing extra to compile, which keeps the installer simple on both Apple Silicon and Intel Macs.
- Tests running on Node.js 24.13 print a warning that the feature is experimental.
- It cannot encrypt the database file. Messages are protected by owner-only file permissions and FileVault, as described in [Risks and protections](../security/risks.md). The WhatsApp session needs its own encryption.
