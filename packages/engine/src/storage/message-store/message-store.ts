import type { DatabaseSync } from "node:sqlite";
import type {
  Chat,
  DeletedMessageRef,
  Message,
  MessageContent,
  MessageRef,
  SourceName,
} from "@siftara/core";
import { inTransaction } from "@siftara/sqlite";
import { toChat, toMessage } from "../rows.ts";

export class MessageStore {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  /**
   * Returns false, changing nothing in the message, if it was already saved.
   * The exception is a message that could not be decrypted before: it gets its real content.
   */
  save(message: Message, chat: Chat): boolean {
    if (message.ref.chatId !== chat.chatId) {
      throw new Error("The message does not belong to this chat");
    }
    return inTransaction(this.#db, () => {
      this.saveChat(chat);
      return this.#insertMessage(message);
    });
  }

  /** Returns false if the message is unknown or was deleted. New words bring back a message that was done. */
  edit(ref: MessageRef, content: MessageContent): boolean {
    return this.#replaceContent(
      content,
      `source = ? AND chat_id = ? AND sender_id = ? AND external_id = ?
       AND content ->> 'kind' <> 'deleted'`,
      [ref.source, ref.chatId, ref.senderId, ref.messageId],
      "content = ?, done_at = NULL",
    );
  }

  /** Erases the text but keeps the message, so the inbox can show that something was there. */
  markDeleted({ source, chatId, messageId }: DeletedMessageRef): boolean {
    return this.#replaceContent(
      { kind: "deleted" },
      "source = ? AND chat_id = ? AND external_id = ?",
      [source, chatId, messageId],
    );
  }

  /** Also drops earlier labels, whose reasons may repeat the old text. The next run labels it again. */
  #replaceContent(
    content: MessageContent,
    condition: string,
    values: string[],
    change = "content = ?",
  ): boolean {
    return inTransaction(this.#db, () => {
      this.#db
        .prepare(
          `DELETE FROM classifications
           WHERE message_id IN (SELECT id FROM messages WHERE ${condition})`,
        )
        .run(...values);
      const { changes } = this.#db
        .prepare(`UPDATE messages SET ${change} WHERE ${condition}`)
        .run(JSON.stringify(content), ...values);
      return changes > 0;
    });
  }

  find(ref: MessageRef): Message | undefined {
    const row = this.#db
      .prepare(
        `SELECT * FROM messages
         WHERE source = ? AND chat_id = ? AND sender_id = ? AND external_id = ?`,
      )
      .get(ref.source, ref.chatId, ref.senderId, ref.messageId);
    return row && toMessage(row);
  }

  findChat(source: SourceName, chatId: string): Chat | undefined {
    const row = this.#db
      .prepare("SELECT * FROM chats WHERE source = ? AND chat_id = ?")
      .get(source, chatId);
    return row && toChat(row);
  }

  /** Keeps the known name and phone number when none is given. */
  saveChat({ source, chatId, name, type, phone }: Chat): void {
    this.#db
      .prepare(
        `INSERT INTO chats (source, chat_id, name, type, phone) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT DO UPDATE SET name = coalesce(excluded.name, name),
           phone = coalesce(excluded.phone, phone), type = excluded.type`,
      )
      .run(source, chatId, name, type, phone ?? null);
  }

  #insertMessage(message: Message): boolean {
    const { ref } = message;
    const { changes } = this.#db
      .prepare(
        `INSERT INTO messages (
           source, chat_id, sender_id, external_id, sender_name, sent_at, from_me,
           content, reply_to_external_id, mentions_me, replies_to_me, is_read
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (source, chat_id, sender_id, external_id) DO UPDATE
           SET content = excluded.content,
               reply_to_external_id = excluded.reply_to_external_id,
               mentions_me = excluded.mentions_me,
               replies_to_me = excluded.replies_to_me,
               done_at = NULL
           WHERE content ->> 'kind' = 'undecrypted'
             AND excluded.content ->> 'kind' <> 'undecrypted'`,
      )
      .run(
        ref.source,
        ref.chatId,
        ref.senderId,
        ref.messageId,
        message.senderName,
        message.sentAt,
        Number(message.fromMe),
        JSON.stringify(message.content),
        message.replyToMessageId,
        Number(message.mentionsMe),
        Number(message.repliesToMe),
        Number(message.isRead),
      );
    return changes === 1;
  }
}
