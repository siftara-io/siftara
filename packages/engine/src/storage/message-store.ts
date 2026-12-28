import type { DatabaseSync, SQLOutputValue } from "node:sqlite";
import {
  chatSchema,
  messageSchema,
  type Chat,
  type DeletedMessageRef,
  type Message,
  type MessageContent,
  type MessageRef,
  type SourceName,
} from "@siftara/core";
import { inTransaction } from "@siftara/sqlite";

type Row = Record<string, SQLOutputValue>;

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

  /** Returns false if the message is unknown or was deleted. */
  edit(ref: MessageRef, content: MessageContent): boolean {
    return this.#replaceContent(
      content,
      `source = ? AND chat_id = ? AND sender_id = ? AND external_id = ?
       AND content ->> 'kind' <> 'deleted'`,
      [ref.source, ref.chatId, ref.senderId, ref.messageId],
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
  ): boolean {
    return inTransaction(this.#db, () => {
      this.#db
        .prepare(
          `DELETE FROM classifications
           WHERE message_id IN (SELECT id FROM messages WHERE ${condition})`,
        )
        .run(...values);
      const { changes } = this.#db
        .prepare(`UPDATE messages SET content = ? WHERE ${condition}`)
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

  /** Keeps the known name when none is given. */
  saveChat({ source, chatId, name, type }: Chat): void {
    this.#db
      .prepare(
        `INSERT INTO chats (source, chat_id, name, type) VALUES (?, ?, ?, ?)
         ON CONFLICT DO UPDATE SET name = coalesce(excluded.name, name), type = excluded.type`,
      )
      .run(source, chatId, name, type);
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
               replies_to_me = excluded.replies_to_me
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

function toChat(row: Row): Chat {
  return chatSchema.parse({
    source: row["source"],
    chatId: row["chat_id"],
    name: row["name"],
    type: row["type"],
  });
}

function toMessage(row: Row): Message {
  return messageSchema.parse({
    ref: {
      source: row["source"],
      chatId: row["chat_id"],
      senderId: row["sender_id"],
      messageId: row["external_id"],
    },
    senderName: row["sender_name"],
    sentAt: row["sent_at"],
    fromMe: row["from_me"] === 1,
    content: JSON.parse(String(row["content"])) as unknown,
    replyToMessageId: row["reply_to_external_id"],
    mentionsMe: row["mentions_me"] === 1,
    repliesToMe: row["replies_to_me"] === 1,
    isRead: row["is_read"] === 1,
  });
}
