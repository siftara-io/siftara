# 0008: Read Google Calendar and Gmail with the user's own project

**Status:** Accepted, December 2026

## Context

Plans and requests also arrive by calendar and email. Google lets an app read them only through a registered project. An app offered to everyone needs Google's review, and one in testing signs its users out every 7 days.

Google also has a [Personal mode](https://support.google.com/cloud/answer/15549945#user-type-personal) for a project that serves only the account that created it. It needs no review and has no 7-day limit.

| Option                                    | Why not                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| The calendar's secret address             | Whoever has the link can read the whole calendar, and there is none for Gmail. |
| An app password for Gmail                 | It allows sending and deleting as well as reading.                             |
| One project shared by all of Siftara      | It would need Google's review, and all users would depend on it.               |
| Each user's own project, in Personal mode | Chosen.                                                                        |

## Decision

Each user creates their own project and gives Siftara its file. Siftara asks only for permission to view calendar events and to view email, and only for the one being connected. The user signs in with their own browser, so Siftara never sees the password.

One package, `packages/google`, holds the sign-in and is the only code that contacts Google. The sign-in is saved like the WhatsApp session, as described in [0006](0006-session-encryption.md).

## Consequences

- Google itself refuses any attempt to send, change or delete, even if Siftara had a bug.
- Setting it up takes the user a few minutes, once.
- While the user signs in, Siftara listens for the browser's answer at an address that only the same Mac can reach. It accepts only the answer to its own question, and stops after 5 minutes at most.
- Google sees when Siftara asks for events or email, as it does for any calendar or mail app.
