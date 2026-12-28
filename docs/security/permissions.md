# What Siftara may do

| Action                                | Allowed?                           |
| ------------------------------------- | ---------------------------------- |
| Read and store messages               | Yes                                |
| Sort messages                         | Yes, with a model on your computer |
| Mark messages as read                 | Only the ones you approve          |
| Send, reply, forward, react or delete | Never                              |
| Run commands or open other apps       | Never                              |

The code enforces these limits. They do not depend on the AI behaving well.

## Where your messages go

Messages travel from WhatsApp to your computer and stay there. No hosted AI service sees them. Siftara only asks a model at an address on the same computer, and refuses the ones that Ollama would run in its cloud.

## Never put in the repository

Real messages, names, phone numbers, session files or databases. Tests, issues and screenshots use invented examples.

See also: [Risks and protections](risks.md)
