import {
  ConversationItem,
  type ConversationActions,
} from "./ConversationItem.tsx";
import type { Conversation } from "./conversations.ts";
import "./conversation-list.css";

interface Props extends ConversationActions {
  conversations: readonly Conversation[];
  selectedIds: readonly number[];
}

export function ConversationList({ conversations, ...rest }: Props) {
  return (
    <ul className="messages conversations">
      {conversations.map((conversation) => (
        <ConversationItem
          key={conversation.chatId}
          conversation={conversation}
          {...rest}
        />
      ))}
    </ul>
  );
}
