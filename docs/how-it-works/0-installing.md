# Installing on a Mac

The goal: install Siftara on any Mac, follow a few screens, and have it run by itself from then on.

```mermaid
flowchart LR
  A[Install the app] --> B[Read the<br/>account risk] --> C[Scan the<br/>WhatsApp QR code] --> D[Get the<br/>AI model] --> E[Say what<br/>matters to you] --> F[Runs by itself]
```

| Step             | What you do                                                              |
| ---------------- | ------------------------------------------------------------------------ |
| Install          | Move Siftara to Applications and open it. No developer tools are needed. |
| Link WhatsApp    | Scan a QR code with your phone, once per Mac.                            |
| Get the AI model | Install Ollama if it is missing, then approve the model download.        |
| Set preferences  | Describe what is relevant to you, and choose whether to start at login.  |

After that, Siftara reconnects whenever it starts.

## Good to know

- **Why a QR code?** WhatsApp does not let one app reuse another app's login, even if WhatsApp is already on that Mac.
- **Each Mac is separate.** It has its own link to WhatsApp, and its own messages, corrections and settings.
- **macOS may warn you.** Until the app is signed with a paid Apple Developer account, a Mac that downloads it will block it the first time. Open **System Settings > Privacy & Security** and choose **Open Anyway**. See [why it is not signed](../decisions/0007-unsigned-installer.md).
- **Updating** means replacing the app in Applications. With the code on your Mac, `pnpm run update-app` does it for you.
- **Updates bring up a Keychain prompt.** For the same reason, macOS asks for your login password before a new version can open the saved WhatsApp session.
- **macOS 13 or later is needed**, ideally with Apple Silicon (M1 or newer). Intel Macs need a separate installer.
- **The Mac matters.** The AI model needs several gigabytes of memory and disk space, and will be slow on older Intel Macs.

Next: [Connecting WhatsApp](1-connecting-whatsapp.md)
