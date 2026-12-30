<img src="apps/desktop/build/icon/icon.svg" alt="Siftara logo: a sieve with one gold bar" width="112">

# Siftara

_Less noise. More signal._

Siftara is a private inbox that sifts your messages and shows you the few that matter. It starts with WhatsApp: messages are collected without being marked as read, sorted by an AI model running on your own computer, and shown in a Mac app.

Privacy is the reason it exists. Many AI assistants send your data to models in the cloud. Siftara's model runs on your Mac, so your messages are never sent to an AI service.

> **Status: early development.** The app links to WhatsApp, collects messages, and sorts and shows them. Sorting starts when you press a button, and nothing is marked as read in WhatsApp yet.

## What works today

- Links to a personal WhatsApp account as a linked device and collects private and group messages.
- Leaves messages unread, and never sends, forwards or deletes anything.
- Shows everything people sent you directly under **Personal**.
- Sorts group messages into **Relevant**, **Not sure** and **Low priority**, based on what you say matters to you.
- Lets you mark messages as done, one or several at a time, put them back, and open the chat in WhatsApp.

## What comes next

- Sorting by itself at 08:00, 13:00 and 19:00 Kampala time.
- Correcting mistakes, so that sorting improves.
- Marking messages as read in WhatsApp, only after you approve it.
- Going beyond WhatsApp, starting with a read-only view of Google Calendar and then Gmail. The sign-in is built, but not in the app yet.

The work is tracked in this repository's issues.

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

Sorting also needs [Ollama](https://ollama.com) and the model Siftara uses, [Sunflower](https://huggingface.co/Sunbird/Sunflower-Qwen3.5-9B-GGUF) from Sunbird AI. It is an open model that understands Luganda as well as English, and takes several gigabytes:

```sh
ollama pull hf.co/Sunbird/Sunflower-Qwen3.5-9B-GGUF:Q4_K_M
```

`pnpm run update-app` installs Siftara in Applications, and updates it when you run it again. To work on the code:

```sh
pnpm install
pnpm start      # build and open the app
pnpm dev        # open the app and reload it as you edit
pnpm check      # every check that CI runs
pnpm run package   # build the installer for Apple Silicon (package:intel for Intel)
```
