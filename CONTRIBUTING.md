# Contributing

1. Start from an issue. If the change has no issue, open one first.
2. Write tests for the expected behaviour before the change itself.
3. Make sure `pnpm check` passes. It runs formatting, linting, type checks, unit tests, the build and end-to-end tests.
4. Open a pull request with a single commit and a short, plain-English explanation of what changed and why. Mention the issue it closes.

Changes to the WhatsApp gateway, session storage or the classifier prompt need a check against [What Siftara may do](docs/security/permissions.md) and [Risks and protections](docs/security/risks.md).

**Never include real messages, names, phone numbers or session files** in code, tests, issues, screenshots or logs. Invent examples instead.
