# Schedule and recovery

Collecting is continuous. Sorting runs at 08:00, 13:00 and 19:00 (`Africa/Kampala`), and you can also start it by hand.

## When something goes wrong

| Situation                                 | What Siftara does                                                 |
| ----------------------------------------- | ----------------------------------------------------------------- |
| Computer was asleep at a scheduled time   | Runs once when it wakes, however many runs were missed            |
| Internet drops                            | Reconnects, waiting longer between attempts                       |
| Messages arrived while offline            | Saves them once WhatsApp delivers them after reconnecting         |
| WhatsApp logs Siftara out                 | Stops trying and asks you to link again                           |
| The AI model is not running               | Keeps the messages unsorted, reports it and tries at the next run |
| The model gives a bad answer              | Labels the message uncertain                                      |
| Sorting is interrupted                    | Continues from the last saved batch                               |
| A run is still going when the next is due | Does not start a second one                                       |

The principle behind all of these: **a failure may delay a message, but must never hide it.**

## Knowing it is healthy

The inbox shows the connection state, the last successful run and any error. Logs help with diagnosis, but never contain message text, names or phone numbers.
