# How Siftara works

Start here. Each page answers one question and takes a couple of minutes to read. This is the planned MVP design, and parts of it are not built yet. The [main page](../README.md) says what works today.

```mermaid
flowchart LR
  WA[WhatsApp] --> C[Collect]
  C --> DB[(Local database)]
  DB --> S[Sort<br/>3 times a day]
  S --> DB
  DB --> I[Inbox window]
  I -.->|only what you mark as done| R[Mark as read]
  R -.-> WA
```

Everything except WhatsApp itself runs on your Mac.

## Get started

- [Installing on a Mac](how-it-works/0-installing.md): from download to running by itself

## Follow a message through the system

1. [Connecting WhatsApp](how-it-works/1-connecting-whatsapp.md): how your account is linked
2. [Collecting messages](how-it-works/2-collecting-messages.md): how messages arrive and stay unread
3. [Sorting messages](how-it-works/3-sorting-messages.md): how the AI decides what matters
4. [The inbox](how-it-works/4-the-inbox.md): what you see and can do
5. [Marking as read](how-it-works/5-marking-as-read.md): the one action Siftara takes on your account

Also: [Connecting Google](how-it-works/6-connecting-google.md), to add your calendar and later your email

## Infrastructure

- [What runs where](infrastructure/what-runs-where.md): the app, the AI model and your data
- [Code layout](infrastructure/code-layout.md): how the project is divided
- [Data storage](infrastructure/data-storage.md): what is saved and for how long
- [Schedule and recovery](infrastructure/schedule-and-recovery.md): what happens when something fails
- [Development and releases](infrastructure/development.md): from an issue to a working update

## Security

- [What Siftara may do](security/permissions.md)
- [Risks and protections](security/risks.md)

## Planning

- [MVP scope and roadmap](roadmap.md)
- [Decisions and why we made them](decisions/README.md)
