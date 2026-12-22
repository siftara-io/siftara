# 0003: Hide WhatsApp behind a gateway that cannot send

**Status:** Accepted, December 2026

## Context

A Baileys socket can do everything a linked device can, including sending and deleting messages. Passing it around the application would leave safety depending on every caller being careful.

## Decision

One package owns the socket. It exposes connection status, incoming messages, read-state changes and marking named messages as read. An automated check fails the build if any other package imports Baileys.

## Consequences

- A bug or manipulated model output elsewhere cannot send a message.
- Reviews of what Siftara can do to an account cover one small package.
- Baileys itself still sends protocol traffic such as delivery receipts, which this does not prevent.
