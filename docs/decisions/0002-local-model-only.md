# 0002: Classify with a local model only

**Status:** Accepted, December 2026

## Context

Hosted models are generally stronger, but using one would send other people's private messages to a third party.

## Decision

The MVP classifies messages through Ollama on the same computer. There is no hosted fallback, not even an optional one.

## Consequences

- Message content stays on the machine and there is no cost per message.
- Accuracy is limited by what runs well in 16 GB of memory. We measure this with labelled examples, use rules for the certain cases, and send doubtful ones to **uncertain**.
- Runs take longer, which is acceptable for three scheduled runs a day.
