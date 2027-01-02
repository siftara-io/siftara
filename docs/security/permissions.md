# What Siftara may do

| Action                                    | Allowed?                                            |
| ----------------------------------------- | --------------------------------------------------- |
| Read and store messages                   | Yes                                                 |
| Read the names in your WhatsApp contacts  | Yes, and it never changes them                      |
| Sort messages                             | Yes, with a model on your computer                  |
| Mark messages as read                     | Only the ones you mark as done. You can turn it off |
| Block people                              | Only in Siftara, never in WhatsApp                  |
| Send, reply, forward, react or delete     | Never                                               |
| Open WhatsApp's own app                   | Only when you click a message                       |
| Copy words from a message                 | Only when you click to find it                      |
| Read your Google Calendar and email       | Only after you connect them                         |
| Change, send or delete anything in Google | Never                                               |
| Open your browser                         | Only to sign in to Google                           |
| Run commands or open any other app        | Never                                               |

Marking as read is on at first, with separate switches in Settings for personal and group messages. See [Marking as read](../how-it-works/5-marking-as-read.md).

The code enforces these limits. They do not depend on the AI behaving well.

Opening WhatsApp shows you the chat so you can answer there yourself. Siftara never fills in a reply. The link is built by the engine from the saved chat, so neither a message nor the window can choose where it leads. **Find in WhatsApp** copies a few words of that one message, for you to paste into WhatsApp's search. They stay on the clipboard until you copy something else, so a clipboard app or your other Apple devices may see them. WhatsApp marks a chat as read when you open it, as it always does.

Google is asked only for permission to view, so it would refuse a change even if Siftara had a bug. See [Connecting Google](../how-it-works/6-connecting-google.md).

## Where your messages go

Messages travel from WhatsApp to your computer and stay there. No hosted AI service sees them. Siftara only asks a model at an address on the same computer, and refuses the ones that Ollama would run in its cloud.

Calendar events and email go straight from Google to your computer, and also stay there.

## Never put in the repository

Real messages, names, phone numbers, session files, Google project files or databases. Tests, issues and screenshots use invented examples.

See also: [Risks and protections](risks.md)
