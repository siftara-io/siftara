# 0001: Use Baileys directly, without OpenClaw

**Status:** Accepted, December 2026

## Context

OpenClaw is a general-purpose agent platform that connects to WhatsApp through Baileys. The MVP needs only to collect, classify and display messages.

## Decision

Build on Baileys directly.

## Consequences

- There is far less code with access to private messages, and no agent able to run tools or send messages.
- We must handle linking, reconnecting and scheduling ourselves.
- Baileys is still unofficial, so the account risk is the same either way.
- If Siftara grows into a wider assistant, OpenClaw can be reconsidered as another client of the stored data.
