# Siftara

_Less noise. More signal._

Siftara is a private inbox that sifts your messages and shows you the few that matter. It starts with WhatsApp: messages are collected without being marked as read, sorted three times a day by an AI model running on your own computer, and shown in a Mac app where you decide what to mark as read.

> **Status: early development.** The app can link a WhatsApp account and save its messages, but it cannot sort or show them yet. The MVP is tracked in this repository's issues.

## What the MVP does

- Links to a personal WhatsApp account as a linked device and collects private and group text messages.
- Leaves messages unread, and never sends, forwards or deletes anything.
- Sorts messages at 08:00, 13:00 and 19:00 Kampala time into **relevant**, **uncertain** and **low priority**, with a reason for each.
- Shows the result in a Mac app, where you can correct mistakes and mark messages as read.
- Keeps message content on your machine. Classification uses a local model through Ollama.

## Know the risk first

Siftara uses [Baileys](https://github.com/WhiskeySockets/Baileys), an unofficial WhatsApp Web library that is not affiliated with or endorsed by WhatsApp. WhatsApp may restrict or ban accounts that use unofficial clients, and being read-only does not remove that risk. Try it with a secondary account first.

## Documentation

**[Start with how Siftara works](docs/README.md)**, a set of short pages with diagrams.

- [What runs where](docs/infrastructure/what-runs-where.md)
- [What Siftara may do](docs/security/permissions.md)
- [MVP scope and roadmap](docs/roadmap.md)
- [Contributing](CONTRIBUTING.md)

## Running the project

There is no download yet. You need Node.js 24 and pnpm; exact versions are in `.tool-versions`.

`pnpm run update-app` installs Siftara in Applications, and updates it when you run it again. To work on the code:

```sh
pnpm install
pnpm start      # build and open the app
pnpm dev        # open the app and reload it as you edit
pnpm check      # every check that CI runs
pnpm run package   # build the installer for Apple Silicon (package:intel for Intel)
```
