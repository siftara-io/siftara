# Connecting Google

Siftara will be able to read your calendar, and later your email. It can never change them. The sign-in is built, but there is no button for it in the app yet.

You need a Google project of your own, because Google only answers registered apps. It is free, works only for your account and takes a few minutes, once.

1. Open Google's [setup page for personal use](https://console.cloud.google.com/auth/overview/personal), signed in to the account whose calendar and email you want to see.
2. Let it create a new project. Choose **Desktop app** as the application type and leave the option for AI agents off.
3. Accept the terms, choose **Continue**, then **Download JSON**. Google shows this only once.
4. Turn on the [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com) and the [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com). Check that your new project is selected at the top of each page.

Keep the file on your Mac, outside this repository, and do not share it.

## How the sign-in works

```mermaid
sequenceDiagram
  participant S as Siftara
  participant B as Your browser
  participant G as Google
  S->>B: Opens Google's sign-in page
  B->>G: You sign in and approve reading
  G->>B: One-time code
  B->>S: Code, inside your Mac
  S->>G: Exchanges the code for access
```

The access is saved encrypted, with a key that only the Keychain can unlock. To end it, disconnect in Siftara or remove the app in your [Google account](https://myaccount.google.com/connections).

See also: [What Siftara may do](../security/permissions.md)
