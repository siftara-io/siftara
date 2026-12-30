# MVP scope and roadmap

## The goal

Open one app three times a day and trust that nothing important is hiding in the messages it calls low priority.

## In scope

One user and one WhatsApp account, in an app that installs on any Mac. Text messages and media captions from private and group chats. Scheduled sorting with a local model, a dashboard, corrections, and marking messages as read after approval.

## Out of scope

- Sending, replying, forwarding or deleting. This is a permanent rule for the WhatsApp connection, not a postponed feature.
- Understanding images, voice notes and video. These appear as placeholders, such as "voice note", and are never silently dropped.
- Statuses, channels and calls.
- Telegram, sharing data between Macs, hosted deployment, multiple users, Windows and mobile apps.

## After the MVP

Reading Google Calendar, then Gmail, has begun early. See [decision 0008](decisions/0008-google-read-only.md).

## Milestones

| Milestone             | Done when                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------- |
| **M1 Foundations**    | The project builds, tests and runs in CI, with storage and shared types in place.         |
| **M2 Capture**        | A secondary account's messages are stored for several days and stay unread on the phone.  |
| **M3 Classification** | Scheduled runs sort messages locally and meet the accuracy targets below.                 |
| **M4 Inbox**          | The installed app shows results, accepts corrections and marks approved messages as read. |
| **M5 Hardening**      | Security checks pass and a week-long trial on the secondary account succeeds.             |

Work is tracked in GitHub issues; this page describes intent, not progress.

## Success targets

These are starting targets, to be revisited once there is real data.

- At least 95% of truly relevant messages land in **relevant** or **uncertain**. Missing something important is the worst failure.
- At least 70% of messages shown as **relevant** really are.
- No message is marked as read without an explicit approval.
- No message content leaves the machine, except through WhatsApp itself. The same will hold for calendar events and email, which only Google also has.

## Open questions

1. **Which local model?** To be chosen by measuring candidates on labelled examples, including mixed English and Luganda, on a 16 GB Apple Silicon machine.
2. **How well does marking as read synchronise?** Behaviour across the phone, unread badges and group chats needs testing on a real account.
3. **When is the primary account safe to connect?** Decide after the M5 trial, accepting that some risk always remains.
